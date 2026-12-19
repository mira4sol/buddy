import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '@/db'
import { classTerms, courseWeeks, courses, weekItems } from '@/db/schema'
import { BadRequestError, ConflictError, NotFoundError } from '@/utils/errors'
import { awardWeek } from './progress.service'
import { activeTerm, requireActiveTerm } from './terms.service'
import type { CourseInput, WeekInput } from '@/utils/dto/courses.dto'

type ItemRow = typeof weekItems.$inferSelect

const asLecture = ({ id, title, kind, url, pdfUrl, pdfFileUrl }: ItemRow) => ({ id, title, kind, url, pdfUrl, pdfFileUrl })
const asAssessment = ({ id, title, url, xp }: ItemRow) => ({ id, title, url, xp })

const courseQuery = {
  columns: { id: true, code: true, title: true, units: true, kind: true },
  with: {
    weeks: {
      orderBy: asc(courseWeeks.week),
      with: { items: { orderBy: asc(weekItems.position) } },
    },
  },
} as const

type CourseRow = Pick<typeof courses.$inferSelect, 'id' | 'code' | 'title' | 'units' | 'kind'> & {
  weeks: Array<typeof courseWeeks.$inferSelect & { items: Array<ItemRow> }>
}

const toCourse = ({ weeks, ...course }: CourseRow) => ({
  ...course,
  weeks: weeks.map((w) => ({
    week: w.week,
    title: w.title,
    xp: w.xp,
    lectures: w.items.filter((i) => i.type === 'lecture').map(asLecture),
    assessments: w.items.filter((i) => i.type === 'assessment').map(asAssessment),
  })),
})

/** Every course of the class's active semester, with its weeks and what is in them. */
export const listCourses = async (classId: string) => {
  const term = await activeTerm(classId)
  if (!term) return []
  const rows = await db.query.courses.findMany({
    ...courseQuery,
    where: eq(courses.termId, term.id),
    orderBy: [asc(courses.createdAt), asc(courses.code)],
  })
  return rows.map(toCourse)
}

/** A course of this class, in any of its semesters. */
const requireCourse = async (classId: string, courseId: string) => {
  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .innerJoin(classTerms, eq(classTerms.id, courses.termId))
    .where(and(eq(courses.id, courseId), eq(classTerms.classId, classId)))
  if (!course) throw new NotFoundError('Course')
  return course
}

export const getCourse = async (classId: string, courseId: string) => {
  await requireCourse(classId, courseId)
  const row = await db.query.courses.findFirst({ ...courseQuery, where: eq(courses.id, courseId) })
  if (!row) throw new NotFoundError('Course')
  return toCourse(row)
}

/** The assessments Miva courses usually have, by the week they come after. */
const usualAssessments: Partial<Record<number, string>> = {
  4: 'Mid-Semester Assessment',
  9: 'End-of-Semester Assessment',
}

const rejectTakenCode = async (termId: string, code: string, exceptId?: string) => {
  const [taken] = await db
    .select({ id: courses.id })
    .from(courses)
    .where(and(eq(courses.termId, termId), eq(courses.code, code)))
  if (taken && taken.id !== exceptId) throw new ConflictError('This class already has that course', 'COURSE_EXISTS')
}

/** Adds a course with all its weeks, untitled, ready for a rep or moderator to fill in. */
export const createCourse = async (classId: string, input: CourseInput) => {
  const term = await requireActiveTerm(classId)
  await rejectTakenCode(term.id, input.code)
  const courseId = await db.transaction(async (tx) => {
    const [course] = await tx.insert(courses).values({ ...input, termId: term.id }).returning({ id: courses.id })
    const weeks = await tx
      .insert(courseWeeks)
      .values(Array.from({ length: term.weeks }, (_, i) => ({ courseId: course.id, week: i + 1 })))
      .returning({ id: courseWeeks.id, week: courseWeeks.week })
    await tx.insert(weekItems).values(
      weeks.flatMap(({ id: weekId, week }) => {
        const lecture = { weekId, type: 'lecture' as const, position: 1, kind: 'video_lecture' as const }
        const title = usualAssessments[week]
        return title ? [lecture, { weekId, type: 'assessment' as const, position: 1, title }] : [lecture]
      })
    )
    return course.id
  })
  return getCourse(classId, courseId)
}

export const updateCourse = async (classId: string, courseId: string, input: CourseInput) => {
  await requireCourse(classId, courseId)
  const [course] = await db.select({ termId: courses.termId }).from(courses).where(eq(courses.id, courseId))
  await rejectTakenCode(course.termId, input.code, courseId)
  await db.update(courses).set(input).where(eq(courses.id, courseId))
  return getCourse(classId, courseId)
}

/** Removes a course for the whole class. XP students already earned from it stays. */
export const deleteCourse = async (classId: string, courseId: string): Promise<void> => {
  await requireCourse(classId, courseId)
  await db.delete(courses).where(eq(courses.id, courseId))
}

/**
 * Replaces one week. Items sent with their id keep it, and so keep the
 * students' ticks; items left out are removed.
 */
export const saveWeek = async (classId: string, courseId: string, week: number, input: WeekInput) => {
  await requireCourse(classId, courseId)
  await db.transaction(async (tx) => {
    const [row] = await tx
      .update(courseWeeks)
      .set({ title: input.title, xp: input.xp })
      .where(and(eq(courseWeeks.courseId, courseId), eq(courseWeeks.week, week)))
      .returning({ id: courseWeeks.id })
    if (!row) throw new NotFoundError('Week')

    const existing = await tx
      .select({ id: weekItems.id, type: weekItems.type })
      .from(weekItems)
      .where(eq(weekItems.weekId, row.id))
    const typeOf = new Map(existing.map((i) => [i.id, i.type]))
    const next = [
      ...input.lectures.map((l, i) => ({ ...l, type: 'lecture' as const, position: i + 1, xp: null })),
      ...input.assessments.map((a, i) => ({
        ...a, type: 'assessment' as const, position: i + 1, kind: null, pdfUrl: null, pdfFileUrl: null,
      })),
    ]
    const kept = next.flatMap((i) => (i.id ? [i.id] : []))
    if (new Set(kept).size !== kept.length || next.some((i) => i.id && typeOf.get(i.id) !== i.type)) {
      throw new BadRequestError('This week changed while you were editing. Reload and try again.', 'STALE_WEEK')
    }
    const gone = existing.filter((i) => !kept.includes(i.id)).map((i) => i.id)
    if (gone.length > 0) await tx.delete(weekItems).where(inArray(weekItems.id, gone))
    for (const { id, ...item } of next) {
      if (id) await tx.update(weekItems).set(item).where(eq(weekItems.id, id))
      else await tx.insert(weekItems).values({ ...item, weekId: row.id })
    }
    // Removing a lecture can finish the week for students who had ticked the rest.
    await awardWeek(tx, row.id)
  })
  return getCourse(classId, courseId)
}
