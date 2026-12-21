import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import type { ClassRole } from '@/db/schema'
import { academicCalendars, classMembers, classTerms, classes, departments, schools, universities } from '@/db/schema'
import { addDays, calendarStatus, dayKey, streaks, weekStart } from '@/utils/day'
import { ConflictError, NotFoundError } from '@/utils/errors'
import { listInvites } from './invites.service'
import { requireUniversityCalendar, type TermInput } from './terms.service'

export type AcademicCalendarInput = {
  name: string
  semester: number
  session: string
  startsOn: string
  endsOn: string
  weeks: number
}

// ---- Universities & academic calendars ----

export const listUniversities = async () => {
  const today = dayKey()
  const [uniRows, calRows] = await Promise.all([
    db.execute<{
      id: string
      name: string
      emailDomain: string | null
      strictDomain: boolean
      schools: number
      departments: number
      classes: number
      students: number
    }>(sql`
      select u.id, u.name, u.email_domain as "emailDomain", u.strict_domain as "strictDomain",
             (select count(*)::int from schools s where s.university_id = u.id) as schools,
             (select count(*)::int from departments d join schools s on s.id = d.school_id where s.university_id = u.id) as departments,
             (select count(*)::int from classes c join departments d on d.id = c.department_id join schools s on s.id = d.school_id where s.university_id = u.id) as classes,
             (select count(*)::int from class_members m join classes c on c.id = m.class_id join departments d on d.id = c.department_id join schools s on s.id = d.school_id where s.university_id = u.id) as students
      from universities u
      order by u.name`),
    db.execute<{
      id: string
      universityId: string
      name: string
      semester: number
      session: string
      startsOn: string
      endsOn: string
      weeks: number
      termsCount: number
    }>(sql`
      select cal.id, cal.university_id as "universityId", cal.name, cal.semester, cal.session,
             cal.starts_on::text as "startsOn", cal.ends_on::text as "endsOn", cal.weeks,
             (select count(*)::int from class_terms t where t.calendar_id = cal.id) as "termsCount"
      from academic_calendars cal
      order by cal.starts_on desc, cal.semester desc`),
  ])
  return uniRows.map((uni) => ({
    ...uni,
    calendars: calRows
      .filter((c) => c.universityId === uni.id)
      .map(({ universityId: _universityId, ...cal }) => ({
        ...cal,
        status: calendarStatus(cal.startsOn, cal.endsOn, today),
      })),
  }))
}

export const createUniversity = async (input: { name: string; emailDomain: string | null; strictDomain: boolean }) => {
  const [university] = await db.insert(universities).values(input).returning({
    id: universities.id,
    name: universities.name,
    emailDomain: universities.emailDomain,
    strictDomain: universities.strictDomain,
  })
  return university
}

export const updateUniversity = async (
  id: string,
  input: { name: string; emailDomain: string | null; strictDomain: boolean }
) => {
  const [university] = await db.update(universities).set(input).where(eq(universities.id, id)).returning({
    id: universities.id,
    name: universities.name,
    emailDomain: universities.emailDomain,
    strictDomain: universities.strictDomain,
  })
  if (!university) throw new NotFoundError('University')
  return university
}

export const createAcademicCalendar = async (universityId: string, input: AcademicCalendarInput) => {
  const [uni] = await db.select({ id: universities.id }).from(universities).where(eq(universities.id, universityId))
  if (!uni) throw new NotFoundError('University')
  const [cal] = await db
    .insert(academicCalendars)
    .values({ ...input, universityId })
    .returning({
      id: academicCalendars.id,
      name: academicCalendars.name,
      semester: academicCalendars.semester,
      session: academicCalendars.session,
      startsOn: academicCalendars.startsOn,
      endsOn: academicCalendars.endsOn,
      weeks: academicCalendars.weeks,
    })
  return { ...cal, status: calendarStatus(cal.startsOn, cal.endsOn, dayKey()), termsCount: 0 }
}

export const updateAcademicCalendar = async (universityId: string, calendarId: string, input: AcademicCalendarInput) => {
  const [cal] = await db
    .update(academicCalendars)
    .set(input)
    .where(and(eq(academicCalendars.id, calendarId), eq(academicCalendars.universityId, universityId)))
    .returning({
      id: academicCalendars.id,
      name: academicCalendars.name,
      semester: academicCalendars.semester,
      session: academicCalendars.session,
      startsOn: academicCalendars.startsOn,
      endsOn: academicCalendars.endsOn,
      weeks: academicCalendars.weeks,
    })
  if (!cal) throw new NotFoundError('Academic calendar')
  return { ...cal, status: calendarStatus(cal.startsOn, cal.endsOn, dayKey()) }
}

/** Fails with 409 while any class term references it (foreign key). */
export const deleteAcademicCalendar = async (universityId: string, calendarId: string): Promise<void> => {
  const gone = await db
    .delete(academicCalendars)
    .where(and(eq(academicCalendars.id, calendarId), eq(academicCalendars.universityId, universityId)))
    .returning({ id: academicCalendars.id })
  if (gone.length === 0) throw new NotFoundError('Academic calendar')
}

// ---- Schools, departments and classes ----

/** Schools with their departments and classes, with the counts the admin pages show. */
export const getAcademicTree = async () => {
  const [schoolRows, departmentRows, classRows] = await Promise.all([
    db
      .select({
        id: schools.id,
        name: schools.name,
        universityId: schools.universityId,
        university: universities.name,
      })
      .from(schools)
      .innerJoin(universities, eq(universities.id, schools.universityId))
      .orderBy(asc(schools.name)),
    db
      .select({ id: departments.id, schoolId: departments.schoolId, name: departments.name, programme: departments.programme })
      .from(departments)
      .orderBy(asc(departments.name)),
    db.execute<{
      id: string
      departmentId: string
      name: string
      level: number | null
      semester: number | null
      session: string | null
      startsOn: string | null
      endsOn: string | null
      students: number
      groups: number
      courses: number
    }>(sql`
      select c.id, c.department_id as "departmentId", c.name, t.level, cal.semester, cal.session,
             cal.starts_on::text as "startsOn", cal.ends_on::text as "endsOn",
             (select count(*)::int from class_members m where m.class_id = c.id) as students,
             (select count(*)::int from study_groups g where g.class_id = c.id) as groups,
             (select count(*)::int from courses x where x.term_id = t.id) as courses
      from classes c
      left join class_terms t on t.class_id = c.id and t.is_active
      left join academic_calendars cal on cal.id = t.calendar_id
      order by t.level nulls last, cal.semester, c.name`),
  ])
  return schoolRows.map((school) => ({
    ...school,
    departments: departmentRows
      .filter((d) => d.schoolId === school.id)
      .map(({ schoolId: _schoolId, ...d }) => ({
        ...d,
        classes: classRows.filter((c) => c.departmentId === d.id).map(({ departmentId: _departmentId, ...c }) => c),
      })),
  }))
}

export const createSchool = async (name: string, universityId?: string) => {
  let targetUniversityId = universityId
  if (targetUniversityId) {
    const [found] = await db.select({ id: universities.id }).from(universities).where(eq(universities.id, targetUniversityId))
    if (!found) throw new NotFoundError('University')
  } else {
    const [university] = await db.select({ id: universities.id }).from(universities).orderBy(asc(universities.createdAt)).limit(1)
    if (!university) throw new ConflictError('Add a university first (pnpm db:seed)')
    targetUniversityId = university.id
  }
  const [school] = await db.insert(schools).values({ name, universityId: targetUniversityId }).returning({ id: schools.id, name: schools.name })
  return school
}

export const renameSchool = async (id: string, name: string) => {
  const [school] = await db.update(schools).set({ name }).where(eq(schools.id, id)).returning({ id: schools.id, name: schools.name })
  if (!school) throw new NotFoundError('School')
  return school
}

/** Fails with 409 while it still has departments (foreign key). */
export const deleteSchool = async (id: string): Promise<void> => {
  const gone = await db.delete(schools).where(eq(schools.id, id)).returning({ id: schools.id })
  if (gone.length === 0) throw new NotFoundError('School')
}

export const createDepartment = async (input: { schoolId: string; name: string; programme: string }) => {
  const [school] = await db.select({ id: schools.id }).from(schools).where(eq(schools.id, input.schoolId))
  if (!school) throw new NotFoundError('School')
  const [department] = await db.insert(departments).values(input).returning({ id: departments.id, name: departments.name })
  return department
}

export const updateDepartment = async (id: string, input: { name: string; programme: string }) => {
  const [department] = await db.update(departments).set(input).where(eq(departments.id, id)).returning({ id: departments.id, name: departments.name })
  if (!department) throw new NotFoundError('Department')
  return department
}

/** Fails with 409 while it still has classes (foreign key). */
export const deleteDepartment = async (id: string): Promise<void> => {
  const gone = await db.delete(departments).where(eq(departments.id, id)).returning({ id: departments.id })
  if (gone.length === 0) throw new NotFoundError('Department')
}

/** A new set of students, attached to a current or upcoming university academic calendar. */
export const createClass = async (input: { departmentId: string; name: string; term: TermInput }) => {
  const [dept] = await db
    .select({ id: departments.id, universityId: schools.universityId })
    .from(departments)
    .innerJoin(schools, eq(schools.id, departments.schoolId))
    .where(eq(departments.id, input.departmentId))
  if (!dept) throw new NotFoundError('Department')
  await requireUniversityCalendar(dept.universityId, input.term.calendarId)
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(classes)
      .values({ departmentId: input.departmentId, name: input.name })
      .returning({ id: classes.id, name: classes.name })
    await tx.insert(classTerms).values({
      classId: created.id,
      calendarId: input.term.calendarId,
      level: input.term.level,
      isActive: true,
    })
    return created
  })
}

export const renameClass = async (id: string, name: string) => {
  const [renamed] = await db.update(classes).set({ name }).where(eq(classes.id, id)).returning({ id: classes.id, name: classes.name })
  if (!renamed) throw new NotFoundError('Class')
  return renamed
}

/** Removes an empty class with its courses and links. Never one with students in it. */
export const deleteClass = async (id: string): Promise<void> => {
  const [member] = await db.select({ id: classMembers.userId }).from(classMembers).where(eq(classMembers.classId, id)).limit(1)
  if (member) throw new ConflictError('This class still has students', 'CLASS_NOT_EMPTY')
  const gone = await db.delete(classes).where(and(eq(classes.id, id))).returning({ id: classes.id })
  if (gone.length === 0) throw new NotFoundError('Class')
}

// ---- People ----

type UserRow = {
  id: string; name: string; email: string; avatar: string | null; whatsapp: string | null; isAdmin: boolean
  role: ClassRole | null; classId: string | null; className: string | null; department: string | null
  schoolId: string | null; school: string | null; groupId: string | null; groupName: string | null
  joinedDay: string; joinedAt: string; lastActiveDay: string | null; xp: number; weekPct: number; days: Array<string>; loginDays: Array<string>
}

/** Every account with its class, XP, streak and how much of this teaching week is ticked. */
export const listUsers = async () => {
  const today = dayKey()
  const rows = await db.execute<UserRow>(sql`
    with this_week as (
      select t.class_id, i.id as item_id
      from class_terms t
      join academic_calendars cal on cal.id = t.calendar_id
      join courses c on c.term_id = t.id
      join course_weeks w on w.course_id = c.id and w.title is not null
        and ${today}::date >= cal.starts_on
        and w.week = least(cal.weeks, div(${today}::date - cal.starts_on, 7) + 1)
      join week_items i on i.week_id = w.id and i.type = 'lecture'
      where t.is_active
    ),
    week_total as (select class_id, count(*) as items from this_week group by class_id),
    week_done as (
      select k.user_id, count(*) as items
      from item_ticks k
      join class_members m on m.user_id = k.user_id
      join this_week tw on tw.item_id = k.item_id and tw.class_id = m.class_id
      group by k.user_id
    ),
    xp as (
      select user_id, sum(xp) as total,
             max(day) filter (where kind = 'daily_login') as last_active,
             array_agg(distinct day::text) filter (where kind = 'daily_login') as login_days
      from xp_events group by user_id
    ),
    ticks as (
      select user_id, array_agg(distinct (completed_at at time zone 'Africa/Lagos')::date::text) as days from item_ticks group by user_id
    )
    select u.id, u.full_name as name, u.email::text as email, u.avatar_url as avatar, u.whatsapp, u.is_admin as "isAdmin",
           m.role, c.id as "classId", c.name as "className", d.name as department, s.id as "schoolId", s.name as school,
           g.id as "groupId", g.name as "groupName",
           (u.created_at at time zone 'Africa/Lagos')::date::text as "joinedDay",
           to_char(u.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "joinedAt",
           xp.last_active::text as "lastActiveDay",
           coalesce(xp.total, 0)::int as xp,
           coalesce(wd.items::float / nullif(wt.items, 0), 0)::float as "weekPct",
           coalesce(ticks.days, '{}') as days,
           coalesce(xp.login_days, '{}') as "loginDays"
    from users u
    left join class_members m on m.user_id = u.id
    left join classes c on c.id = m.class_id
    left join departments d on d.id = c.department_id
    left join schools s on s.id = d.school_id
    left join study_groups g on g.id = m.study_group_id
    left join week_total wt on wt.class_id = c.id
    left join week_done wd on wd.user_id = u.id
    left join xp on xp.user_id = u.id
    left join ticks on ticks.user_id = u.id
    order by u.full_name`)
  return rows.map(({ days, loginDays, ...user }) => ({ ...user, streak: streaks([...days, ...loginDays], today).current }))
}

/** The numbers and charts on the admin overview. */
export const getOverview = async () => {
  const today = dayKey()
  const [people, invites, tree, daily, [ticked]] = await Promise.all([
    listUsers(),
    listInvites(),
    getAcademicTree(),
    db.execute<{ day: string; students: number }>(sql`
      select day::text as day, count(*)::int as students from xp_events
      where kind = 'daily_login' and day > ${addDays(today, -14)}::date group by day`),
    db.execute<{ n: number }>(sql`
      select count(*)::int as n from item_ticks k join week_items i on i.id = k.item_id and i.type = 'lecture'
      where (k.completed_at at time zone 'Africa/Lagos')::date >= ${weekStart(today)}::date`),
  ])
  const weekAgo = addDays(today, -6)
  const activeSince = (day: string) => people.filter((u) => u.lastActiveDay !== null && u.lastActiveDay >= day)
  const active = activeSince(weekAgo)
  const average = (list: typeof people) => (list.length ? list.reduce((sum, u) => sum + u.weekPct, 0) / list.length : 0)
  const perDay = new Map(daily.map((d) => [d.day, d.students]))
  return {
    users: people.length,
    newThisWeek: people.filter((u) => u.joinedDay >= weekAgo).length,
    activeToday: activeSince(today).length,
    activeThisWeek: active.length,
    lecturesThisWeek: ticked?.n ?? 0,
    averageWeekPct: average(active),
    daily: Array.from({ length: 14 }, (_, i) => {
      const day = addDays(today, i - 13)
      return { day, students: perDay.get(day) ?? 0 }
    }),
    signups: Array.from({ length: 8 }, (_, i) => {
      const to = addDays(today, -7 * (7 - i))
      const from = addDays(to, -6)
      return { from, to, users: people.filter((u) => u.joinedDay >= from && u.joinedDay <= to).length }
    }),
    schools: tree
      .map((school) => {
        const members = people.filter((u) => u.schoolId === school.id)
        const activeHere = active.filter((u) => u.schoolId === school.id)
        return { id: school.id, name: school.name, students: members.length, active: activeHere.length, weekPct: average(activeHere) }
      })
      .sort((a, b) => b.students - a.students),
    recent: [...people]
      .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
      .slice(0, 6)
      .map(({ id, name, avatar, department, school, joinedDay, joinedAt }) => ({
        id,
        name,
        avatar,
        department,
        school,
        joinedDay,
        joinedAt,
      })),
    liveInvites: invites.filter((i) => i.status === 'active').sort((a, b) => b.uses - a.uses),
  }
}
