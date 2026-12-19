import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import type { Executor } from '@/db'
import { classTerms, classes, courseWeeks, courses, itemTicks, posts, users, weekItems, xpEvents } from '@/db/schema'
import { dayKey } from '@/utils/day'
import { ConflictError, NotFoundError } from '@/utils/errors'
import { readWeeks } from './standings.service'
import { activeTerm } from './terms.service'

/** The student's ticks in the active term (item id -> Lagos day) and the week they have read up to. */
export const getProgress = async (userId: string, classId: string) => {
  const term = await activeTerm(classId)
  if (!term) return { ticks: {}, readWeek: 0 }
  const [rows, weeks] = await Promise.all([
    db
      .select({ itemId: itemTicks.itemId, completedAt: itemTicks.completedAt })
      .from(itemTicks)
      .innerJoin(weekItems, eq(weekItems.id, itemTicks.itemId))
      .innerJoin(courseWeeks, eq(courseWeeks.id, weekItems.weekId))
      .innerJoin(courses, eq(courses.id, courseWeeks.courseId))
      .where(and(eq(itemTicks.userId, userId), eq(courses.termId, term.id))),
    readWeeks(term.id, classId, userId),
  ])
  return {
    ticks: Object.fromEntries(rows.map((r) => [r.itemId, dayKey(r.completedAt)])),
    readWeek: weeks.get(userId)?.readWeek ?? 0,
  }
}

/**
 * Gives a week's XP to everyone (or one student) in the class who has ticked
 * all its lectures and doesn't have it yet. Safe to run any number of times.
 */
export const awardWeek = async (tx: Executor, weekId: string, userId?: string) => {
  const rows = await tx.execute<{ xp: number }>(sql`
    insert into xp_events (user_id, kind, xp, day, week_id)
    select m.user_id, 'week', coalesce(w.xp, c.week_xp), ${dayKey()}::date, w.id
    from course_weeks w
    join courses co on co.id = w.course_id
    join class_terms t on t.id = co.term_id
    join classes c on c.id = t.class_id
    join class_members m on m.class_id = c.id
    where w.id = ${weekId}
      and w.title is not null
      ${userId ? sql`and m.user_id = ${userId}` : sql``}
      and not exists (
        select 1 from week_items i
        where i.week_id = w.id and i.type = 'lecture'
          and not exists (select 1 from item_ticks k where k.item_id = i.id and k.user_id = m.user_id)
      )
    on conflict do nothing
    returning xp`)
  return rows
}

const findItem = async (classId: string, itemId: string) => {
  const [item] = await db
    .select({
      id: weekItems.id,
      type: weekItems.type,
      weekId: courseWeeks.id,
      weekTitle: courseWeeks.title,
      assessmentXp: sql<number>`coalesce(${weekItems.xp}, ${classes.assessmentXp})`,
    })
    .from(weekItems)
    .innerJoin(courseWeeks, eq(courseWeeks.id, weekItems.weekId))
    .innerJoin(courses, eq(courses.id, courseWeeks.courseId))
    .innerJoin(classTerms, and(eq(classTerms.id, courses.termId), classTerms.isActive))
    .innerJoin(classes, eq(classes.id, classTerms.classId))
    .where(and(eq(weekItems.id, itemId), eq(classes.id, classId)))
  if (!item) throw new NotFoundError('Lecture')
  return item
}

/** Ticks or unticks one item and settles the XP that depends on it. */
export const setTick = async (userId: string, classId: string, itemId: string, done: boolean) => {
  const item = await findItem(classId, itemId)
  if (done && item.weekTitle === null) {
    throw new ConflictError('This week isn’t set up yet', 'WEEK_NOT_READY')
  }
  return db.transaction(async (tx) => {
    // One tick at a time per student: two parallel ticks could each miss that the week is now finished.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update')
    const reward =
      item.type === 'assessment'
        ? and(eq(xpEvents.userId, userId), eq(xpEvents.itemId, itemId), eq(xpEvents.kind, 'assessment'))
        : and(eq(xpEvents.userId, userId), eq(xpEvents.weekId, item.weekId), eq(xpEvents.kind, 'week'))

    if (!done) {
      const removed = await tx
        .delete(itemTicks)
        .where(and(eq(itemTicks.userId, userId), eq(itemTicks.itemId, itemId)))
        .returning({ itemId: itemTicks.itemId })
      if (removed.length === 0) return { done: false, xp: 0, weekDone: false }
      const taken = await tx.delete(xpEvents).where(reward).returning({ xp: xpEvents.xp })
      if (item.type === 'lecture') {
        await tx.delete(posts).where(and(eq(posts.authorId, userId), eq(posts.weekId, item.weekId)))
      }
      return { done: false, xp: -taken.reduce((sum, e) => sum + e.xp, 0), weekDone: false }
    }

    await tx.insert(itemTicks).values({ userId, itemId }).onConflictDoNothing()
    if (item.type === 'assessment') {
      const [earned] = await tx
        .insert(xpEvents)
        .values({ userId, kind: 'assessment', xp: item.assessmentXp, day: dayKey(), itemId })
        .onConflictDoNothing()
        .returning({ xp: xpEvents.xp })
      return { done: true, xp: earned?.xp ?? 0, weekDone: false }
    }
    const [earned] = await awardWeek(tx, item.weekId, userId)
    if (earned) {
      await tx.insert(posts).values({ classId, authorId: userId, kind: 'win', weekId: item.weekId }).onConflictDoNothing()
    }
    return { done: true, xp: earned?.xp ?? 0, weekDone: earned !== undefined }
  })
}
