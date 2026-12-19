import { and, asc, count, desc, eq, gte } from 'drizzle-orm'
import { db } from '@/db'
import { academicCalendars, classTerms, classes, courses, departments, schools, universities } from '@/db/schema'
import { calendarStatus, dayKey, teachingWeek } from '@/utils/day'
import { BadRequestError, ConflictError, NotFoundError } from '@/utils/errors'

export type TermInput = { level: number; calendarId: string }

const termColumns = {
  id: classTerms.id,
  calendarId: classTerms.calendarId,
  calendarName: academicCalendars.name,
  level: classTerms.level,
  semester: academicCalendars.semester,
  session: academicCalendars.session,
  startsOn: academicCalendars.startsOn,
  endsOn: academicCalendars.endsOn,
  weeks: academicCalendars.weeks,
  isActive: classTerms.isActive,
}

type TermRow = { startsOn: string; endsOn: string; weeks: number }
const withWeek = <T extends TermRow>(term: T) => {
  const today = dayKey()
  return {
    ...term,
    currentWeek: teachingWeek(term.startsOn, term.weeks, today),
    status: calendarStatus(term.startsOn, term.endsOn, today),
  }
}

const universityOfClass = async (classId: string) => {
  const [row] = await db
    .select({ universityId: universities.id })
    .from(classes)
    .innerJoin(departments, eq(departments.id, classes.departmentId))
    .innerJoin(schools, eq(schools.id, departments.schoolId))
    .innerJoin(universities, eq(universities.id, schools.universityId))
    .where(eq(classes.id, classId))
  if (!row) throw new NotFoundError('Class')
  return row.universityId
}

/** Verifies a calendar belongs to a university and (unless explicitly allowed) has not already ended. */
export const requireUniversityCalendar = async (
  universityId: string,
  calendarId: string,
  options: { allowPast?: boolean } = {}
) => {
  const [calendar] = await db
    .select({
      id: academicCalendars.id,
      universityId: academicCalendars.universityId,
      startsOn: academicCalendars.startsOn,
      endsOn: academicCalendars.endsOn,
    })
    .from(academicCalendars)
    .where(and(eq(academicCalendars.id, calendarId), eq(academicCalendars.universityId, universityId)))
  if (!calendar) throw new NotFoundError('Academic calendar')
  if (!options.allowPast && calendar.endsOn < dayKey()) {
    throw new BadRequestError('Pick a current or upcoming academic calendar', 'CALENDAR_PAST')
  }
  return calendar
}

/** Current and upcoming academic calendars for the class's university (never past ones). */
export const listAvailableCalendars = async (classId: string) => {
  const today = dayKey()
  const universityId = await universityOfClass(classId)
  const rows = await db
    .select({
      id: academicCalendars.id,
      name: academicCalendars.name,
      semester: academicCalendars.semester,
      session: academicCalendars.session,
      startsOn: academicCalendars.startsOn,
      endsOn: academicCalendars.endsOn,
      weeks: academicCalendars.weeks,
    })
    .from(academicCalendars)
    .where(and(eq(academicCalendars.universityId, universityId), gte(academicCalendars.endsOn, today)))
    .orderBy(asc(academicCalendars.startsOn), asc(academicCalendars.semester))
  return rows.map((row) => ({
    ...row,
    status: calendarStatus(row.startsOn, row.endsOn, today),
  }))
}

/** The level, semester and session the class is in now; null before one is set. */
export const activeTerm = async (classId: string) => {
  const [term] = await db
    .select(termColumns)
    .from(classTerms)
    .innerJoin(academicCalendars, eq(academicCalendars.id, classTerms.calendarId))
    .where(and(eq(classTerms.classId, classId), eq(classTerms.isActive, true)))
  return term ? withWeek(term) : null
}

export const requireActiveTerm = async (classId: string) => {
  const term = await activeTerm(classId)
  if (!term) throw new ConflictError('This class has no active semester yet', 'NO_ACTIVE_TERM')
  return term
}

/** A class with where it sits, its XP settings and its active term. */
export const getClass = async (classId: string) => {
  const [row] = await db
    .select({
      id: classes.id,
      name: classes.name,
      department: departments.name,
      programme: departments.programme,
      school: schools.name,
      university: universities.name,
      universityId: universities.id,
      weekXp: classes.weekXp,
      assessmentXp: classes.assessmentXp,
      dailyLoginXp: classes.dailyLoginXp,
    })
    .from(classes)
    .innerJoin(departments, eq(departments.id, classes.departmentId))
    .innerJoin(schools, eq(schools.id, departments.schoolId))
    .innerJoin(universities, eq(universities.id, schools.universityId))
    .where(eq(classes.id, classId))
  if (!row) throw new NotFoundError('Class')
  return { ...row, term: await activeTerm(classId) }
}

export const updateXpSettings = async (
  classId: string,
  settings: { weekXp: number; assessmentXp: number; dailyLoginXp: number }
) => {
  const [row] = await db.update(classes).set(settings).where(eq(classes.id, classId)).returning({ id: classes.id })
  if (!row) throw new NotFoundError('Class')
  return getClass(classId)
}

export const listTerms = async (classId: string) => {
  const rows = await db
    .select({ ...termColumns, courses: count(courses.id) })
    .from(classTerms)
    .innerJoin(academicCalendars, eq(academicCalendars.id, classTerms.calendarId))
    .leftJoin(courses, eq(courses.termId, classTerms.id))
    .where(eq(classTerms.classId, classId))
    .groupBy(classTerms.id, academicCalendars.id)
    .orderBy(desc(classTerms.isActive), desc(classTerms.level), desc(academicCalendars.startsOn), desc(academicCalendars.semester))
  return rows.map(withWeek)
}

const getTermById = async (classId: string, termId: string) => {
  const [term] = await db
    .select(termColumns)
    .from(classTerms)
    .innerJoin(academicCalendars, eq(academicCalendars.id, classTerms.calendarId))
    .where(and(eq(classTerms.id, termId), eq(classTerms.classId, classId)))
  if (!term) throw new NotFoundError('Semester')
  return withWeek(term)
}

/** Adds a semester attached to a current or upcoming university academic calendar. */
export const createTerm = async (classId: string, input: TermInput) => {
  const universityId = await universityOfClass(classId)
  await requireUniversityCalendar(universityId, input.calendarId)
  const [created] = await db
    .insert(classTerms)
    .values({ ...input, classId, isActive: (await activeTerm(classId)) === null })
    .returning({ id: classTerms.id })
  return getTermById(classId, created.id)
}

const inClass = (classId: string, termId: string) => and(eq(classTerms.id, termId), eq(classTerms.classId, classId))

export const updateTerm = async (classId: string, termId: string, input: TermInput) => {
  const [existing] = await db
    .select({ id: classTerms.id, calendarId: classTerms.calendarId })
    .from(classTerms)
    .where(inClass(classId, termId))
  if (!existing) throw new NotFoundError('Semester')
  const universityId = await universityOfClass(classId)
  // Keeping the term's existing calendar is allowed even if it has ended; switching requires a current/upcoming calendar.
  await requireUniversityCalendar(universityId, input.calendarId, { allowPast: existing.calendarId === input.calendarId })
  await db.update(classTerms).set(input).where(inClass(classId, termId))
  return getTermById(classId, termId)
}

/** Moves the whole class to another semester: everyone sees its courses from now on. */
export const activateTerm = async (classId: string, termId: string) =>
  db.transaction(async (tx) => {
    // Lock the class so two people switching at once can't collide on the one-active index.
    await tx.select({ id: classes.id }).from(classes).where(eq(classes.id, classId)).for('update')
    await tx
      .update(classTerms)
      .set({ isActive: false })
      .where(and(eq(classTerms.classId, classId), eq(classTerms.isActive, true)))
    const [updated] = await tx
      .update(classTerms)
      .set({ isActive: true })
      .where(inClass(classId, termId))
      .returning({ id: classTerms.id })
    if (!updated) throw new NotFoundError('Semester')
    const [term] = await tx
      .select(termColumns)
      .from(classTerms)
      .innerJoin(academicCalendars, eq(academicCalendars.id, classTerms.calendarId))
      .where(eq(classTerms.id, updated.id))
    return withWeek(term)
  })
