import { and, count, eq, gt, isNull, ne, sql, sum } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, notifications, posts, studyGroups, users, xpEvents } from '@/db/schema'
import type { Auth } from './session.service'
import { badgesFor, coinsFor, levelFor, starsFor } from '@/utils/constants/game'
import { dayKey } from '@/utils/day'
import { BadRequestError, ConflictError, NotFoundError } from '@/utils/errors'
import { listCourses } from './courses.service'
import { listGroups, requireGroup } from './groups.service'
import { getProgress } from './progress.service'
import { getGroupBoard, getLeaderboard, statsOf, studyStats } from './standings.service'
import { getClass } from './terms.service'

/** Records that the student opened Quad today and gives the daily XP once. Returns the XP just earned. */
const checkIn = async (userId: string, xp: number) => {
  const [earned] = await db
    .insert(xpEvents)
    .values({ userId, kind: 'daily_login', xp, day: dayKey() })
    .onConflictDoNothing()
    .returning({ xp: xpEvents.xp })
  return earned?.xp ?? 0
}

/** The signed-in person, their class and semester, and today's check-in. */
export const getMe = async ({ userId, isAdmin, member }: Auth) => {
  const [klass, people] = await Promise.all([
    member ? getClass(member.classId) : null,
    db
      .select({
        name: users.fullName,
        email: users.email,
        avatar: users.avatarUrl,
        whatsapp: users.whatsapp,
        group: { id: studyGroups.id, name: studyGroups.name },
        feedSeenAt: classMembers.feedSeenAt,
      })
      .from(users)
      .leftJoin(classMembers, eq(classMembers.userId, users.id))
      .leftJoin(studyGroups, eq(studyGroups.id, classMembers.studyGroupId))
      .where(eq(users.id, userId)),
  ])
  const person = people.at(0)
  if (!person) throw new NotFoundError('Account')
  const { group, feedSeenAt, ...profile } = person
  const [dailyXp, [unread], [fresh]] = await Promise.all([
    checkIn(userId, klass?.dailyLoginXp ?? 0),
    db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt))),
    member && feedSeenAt
      ? db
          .select({ n: count() })
          .from(posts)
          .where(
            and(eq(posts.classId, member.classId), eq(posts.kind, 'note'), ne(posts.authorId, userId), gt(posts.createdAt, feedSeenAt))
          )
      : [{ n: 0 }],
  ])
  return {
    id: userId,
    ...profile,
    isAdmin,
    /** New students finish the setup page before anything else. */
    needsSetup: member !== null && profile.whatsapp === null,
    class: klass && member ? { ...klass, role: member.role, group } : null,
    dailyXp,
    unread: unread.n,
    feedNew: fresh.n,
  }
}

/** First visit: the study group the class assigned them, and a WhatsApp number. */
export const finishSetup = async (
  userId: string,
  classId: string,
  input: { whatsapp: string; groupId: string | null }
): Promise<void> => {
  const groups = await listGroups(classId)
  if (groups.length > 0 && !input.groupId) throw new BadRequestError('Pick your study group', 'GROUP_REQUIRED')
  if (input.groupId) await requireGroup(classId, input.groupId)
  await db.transaction(async (tx) => {
    // Only once: after this, moving between groups is up to an admin.
    const [updated] = await tx
      .update(users)
      .set({ whatsapp: input.whatsapp })
      .where(and(eq(users.id, userId), isNull(users.whatsapp)))
      .returning({ id: users.id })
    if (!updated) throw new ConflictError('Your account is already set up', 'SETUP_DONE')
    await tx.update(classMembers).set({ studyGroupId: input.groupId }).where(eq(classMembers.userId, userId))
  })
}

export const updateProfile = async (userId: string, input: { whatsapp: string }) => {
  await db.update(users).set(input).where(eq(users.id, userId))
  return input
}

/** XP, level, coins, streak, stars, badges and the student's team. */
export const getMyStats = async (userId: string, classId: string, groupId: string | null) => {
  const [[total], stats, [notes], board, groups] = await Promise.all([
    db.select({ xp: sum(xpEvents.xp).mapWith(Number) }).from(xpEvents).where(eq(xpEvents.userId, userId)),
    statsOf(classId, userId),
    db.select({ n: count() }).from(posts).where(and(eq(posts.authorId, userId), eq(posts.kind, 'note'))),
    getLeaderboard(classId, 'xp', 'week'),
    getGroupBoard(classId),
  ])
  const xp = total.xp ?? 0
  const mine = board.find((row) => row.userId === userId)
  return {
    xp,
    ...levelFor(xp),
    coins: coinsFor(xp),
    streak: { current: stats.currentStreak, best: stats.bestStreak },
    activeDays: stats.activeDays,
    lecturesDone: stats.lecturesDone,
    lecturesTotal: stats.lecturesTotal,
    weeksDone: stats.weeksDone,
    weekXp: mine?.xp ?? 0,
    weekRank: mine && mine.xp > 0 ? mine.rank : null,
    rankChange: mine?.change ?? 0,
    classSize: board.length,
    stars: starsFor(stats),
    badges: badgesFor(stats, { notes: notes.n, weeklyRank: mine && mine.xp > 0 ? mine.rank : null }),
    team: groups.find((g) => g.id === groupId) ?? null,
  }
}

/** The class by reader stars. */
export const getStarReaders = async (classId: string) => {
  const [stats, people] = await Promise.all([
    studyStats(classId),
    db
      .select({ userId: users.id, name: users.fullName, avatar: users.avatarUrl })
      .from(classMembers)
      .innerJoin(users, eq(users.id, classMembers.userId))
      .where(eq(classMembers.classId, classId)),
  ])
  return people
    .flatMap((p) => {
      const own = stats.get(p.userId)
      if (!own) return []
      const { points, level, title, type } = starsFor(own)
      return [{ ...p, points, level, title, type }]
    })
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
}

export const listNotifications = async (userId: string) =>
  db.execute<{ id: string; type: 'nudge' | 'reply'; actor: string; avatar: string | null; postId: string | null; postKind: 'win' | 'note' | null; read: boolean; createdAt: string }>(sql`
    select n.id, n.type, u.full_name as actor, u.avatar_url as avatar, n.post_id as "postId", p.kind as "postKind",
           n.read_at is not null as read,
           to_char(n.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt"
    from notifications n join users u on u.id = n.actor_id
    left join posts p on p.id = n.post_id
    where n.user_id = ${userId}
    order by n.created_at desc limit 30`)

export const readNotifications = async (userId: string): Promise<void> => {
  await db.update(notifications).set({ readAt: sql`now()` }).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
}

/** A push to open the app; one per classmate per day. */
export const nudge = async (actorId: string, classId: string, userId: string) => {
  if (actorId === userId) throw new BadRequestError('You can’t nudge yourself')
  const [classmate] = await db
    .select({ userId: classMembers.userId })
    .from(classMembers)
    .where(and(eq(classMembers.userId, userId), eq(classMembers.classId, classId)))
  if (!classmate) throw new NotFoundError('Classmate')
  const [sent] = await db
    .insert(notifications)
    .values({ userId, actorId, type: 'nudge', day: dayKey() })
    .onConflictDoNothing()
    .returning({ id: notifications.id })
  if (!sent) throw new ConflictError('You already nudged them today', 'NUDGE_LIMIT')
}

/** Individual profile with stats, badges, and full course-by-course progress for any signed-in viewer. */
export const getUserProfile = async (viewer: Auth, targetUserId: string) => {
  const [target] = await db
    .select({
      id: users.id,
      name: users.fullName,
      email: users.email,
      avatar: users.avatarUrl,
      whatsapp: users.whatsapp,
      createdAt: users.createdAt,
      classId: classMembers.classId,
      role: classMembers.role,
      group: { id: studyGroups.id, name: studyGroups.name },
    })
    .from(users)
    .leftJoin(classMembers, eq(classMembers.userId, users.id))
    .leftJoin(studyGroups, eq(studyGroups.id, classMembers.studyGroupId))
    .where(eq(users.id, targetUserId))
  if (!target) throw new NotFoundError('User')

  const canSeeContact =
    viewer.isAdmin ||
    viewer.userId === target.id ||
    (viewer.member !== null && target.classId !== null && viewer.member.classId === target.classId && viewer.member.role !== 'student')

  const base = {
    id: target.id,
    name: target.name,
    avatar: target.avatar,
    email: canSeeContact ? target.email : null,
    whatsapp: canSeeContact ? target.whatsapp : null,
    joinedDay: dayKey(target.createdAt),
  }

  if (!target.classId || !target.role) {
    return { ...base, class: null, stats: null, readWeek: 0, courses: [] }
  }

  const [klass, stats, classCourses, progress] = await Promise.all([
    getClass(target.classId),
    getMyStats(target.id, target.classId, target.group?.id ?? null),
    listCourses(target.classId),
    getProgress(target.id, target.classId),
  ])

  const currentWeek = klass?.term?.currentWeek ?? 0
  const ticks = progress.ticks
  const courses = classCourses.map((course) => {
    const weeks = course.weeks.map((w) => {
      const ready = w.title !== null
      const lecturesTotal = w.lectures.length
      const lecturesDone = w.lectures.filter((l) => l.id in ticks).length
      const done = ready && lecturesTotal > 0 && lecturesDone === lecturesTotal
      const behind = ready && !done && currentWeek > 0 && w.week < currentWeek
      return { week: w.week, title: w.title, ready, lecturesDone, lecturesTotal, done, behind }
    })
    const lecturesTotal = weeks.reduce((s, w) => s + w.lecturesTotal, 0)
    const lecturesDone = weeks.reduce((s, w) => s + w.lecturesDone, 0)
    const assessments = course.weeks.flatMap((w) => w.assessments)
    const assessmentsTotal = assessments.length
    const assessmentsDone = assessments.filter((a) => a.id in ticks).length
    const weeksDone = weeks.filter((w) => w.done).length
    const behindBy = weeks.filter((w) => w.behind).length
    return {
      id: course.id,
      code: course.code,
      title: course.title,
      units: course.units,
      kind: course.kind,
      lecturesDone,
      lecturesTotal,
      assessmentsDone,
      assessmentsTotal,
      weeksDone,
      weeksTotal: weeks.length,
      behindBy,
      pct: lecturesTotal > 0 ? lecturesDone / lecturesTotal : 0,
      weeks,
    }
  })

  return {
    ...base,
    class: klass ? { ...klass, role: target.role, group: target.group } : null,
    stats,
    readWeek: progress.readWeek,
    courses,
  }
}
