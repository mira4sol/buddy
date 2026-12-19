import { and, desc, eq, isNull } from 'drizzle-orm'
import { closeDbConnection, db } from '@/db'
import {
  academicCalendars,
  classMembers,
  classTerms,
  classes,
  courseWeeks,
  courses,
  departments,
  inviteLinks,
  lectureKind,
  schools,
  studyGroups,
  universities,
  users,
  weekItems,
} from '@/db/schema'
import { newInviteToken } from '@/services/invites.service'
import { Env } from '@/utils/constants/Env'
import { DEFAULT_WEEKS } from '@/utils/constants/game'
import { dayKey } from '@/utils/day'
import { logger } from '@/utils/logger'
import { z } from 'zod'
import outlines from './courses.json'

/*
 * Miva University -> School of Computing -> Artificial Intelligence -> the May
 * 2026 cohort in 100L second semester, with its 8 courses and study groups 1-7.
 * Safe to run again: it only adds what is missing and never overwrites edits.
 */

const outlineSchema = z.array(
  z.object({
    code: z.string(),
    title: z.string(),
    units: z.number(),
    weeks: z
      .array(
        z.object({
          week: z.number(),
          title: z.string(),
          lectures: z.array(
            z.object({
              title: z.string(),
              kind: z.enum(lectureKind.enumValues),
              url: z.url().nullable(),
              pdfUrl: z.url().nullable(),
              pdfFileUrl: z.url().nullable(),
            })
          ),
          assessments: z.array(z.string()),
        })
      )
      .length(DEFAULT_WEEKS),
  })
)

/** Next Miva semester: starts Mon 11 Jan 2027, 12 teaching weeks + 1 buffer/exam week ending Sun 11 Apr 2027. */
const CALENDAR = {
  name: '2026/2027 Second Semester',
  semester: 2,
  session: '2026/2027',
  startsOn: '2027-01-11',
  endsOn: '2027-04-11',
  weeks: DEFAULT_WEEKS,
}

const seed = async () => {
  const data = outlineSchema.parse(outlines)

  const adminInvite = await db.transaction(async (tx) => {
    let seededAdminInvite: { email: string; token: string } | null = null
    const name = 'Miva University'
    await tx
      .insert(universities)
      .values({ name, emailDomain: 'miva.edu.ng', strictDomain: true })
      .onConflictDoNothing()
    const [university] = await tx.select().from(universities).where(eq(universities.name, name))

    await tx
      .insert(academicCalendars)
      .values({ ...CALENDAR, universityId: university.id })
      .onConflictDoNothing()
    const [calendar] = await tx
      .select()
      .from(academicCalendars)
      .where(
        and(
          eq(academicCalendars.universityId, university.id),
          eq(academicCalendars.semester, CALENDAR.semester),
          eq(academicCalendars.session, CALENDAR.session)
        )
      )

    const inUniversity = { universityId: university.id, name: 'School of Computing' }
    await tx.insert(schools).values(inUniversity).onConflictDoNothing()
    const [school] = await tx
      .select()
      .from(schools)
      .where(and(eq(schools.universityId, university.id), eq(schools.name, inUniversity.name)))

    const inSchool = { schoolId: school.id, name: 'Artificial Intelligence', programme: 'BSc Artificial Intelligence' }
    await tx.insert(departments).values(inSchool).onConflictDoNothing()
    const [department] = await tx
      .select()
      .from(departments)
      .where(and(eq(departments.schoolId, school.id), eq(departments.name, inSchool.name)))

    const inDepartment = { departmentId: department.id, name: 'May 2026 cohort' }
    const [created] = await tx.insert(classes).values(inDepartment).onConflictDoNothing().returning()
    const [klass] = created
      ? [created]
      : await tx
          .select()
          .from(classes)
          .where(and(eq(classes.departmentId, department.id), eq(classes.name, inDepartment.name)))

    if (created) {
      const [term] = await tx
        .insert(classTerms)
        .values({ classId: klass.id, calendarId: calendar.id, level: 100, isActive: true })
        .returning()
      for (const { weeks, ...course } of data) {
        const [{ id: courseId }] = await tx.insert(courses).values({ ...course, termId: term.id, kind: 'CORE' }).returning()
        for (const { week, title, lectures, assessments } of weeks) {
          const [{ id: weekId }] = await tx.insert(courseWeeks).values({ courseId, week, title }).returning()
          // A week without separate lectures is one item: the week itself.
          const items = lectures.length > 0 ? lectures : [{ title: null, kind: 'video_lecture' as const }]
          await tx.insert(weekItems).values([
            ...items.map((item, i) => ({ ...item, weekId, type: 'lecture' as const, position: i + 1 })),
            ...assessments.map((item, i) => ({ title: item, weekId, type: 'assessment' as const, position: i + 1 })),
          ])
        }
      }
      await tx
        .insert(studyGroups)
        .values(Array.from({ length: 7 }, (_, i) => ({ classId: klass.id, name: `Study group ${i + 1}` })))
    }
    logger.info(created ? `Seeded ${data.length} courses and 7 study groups.` : 'The class is already there; left as it is.')

    const adminEmail = Env.SEED_ADMIN_EMAIL?.toLowerCase()
    if (adminEmail) {
      const [existingAdmin] = await tx
        .select({ id: users.id, isAdmin: users.isAdmin })
        .from(users)
        .where(eq(users.email, adminEmail))
      if (existingAdmin?.isAdmin) {
        logger.info(`Admin account already exists for ${adminEmail}.`)
      } else {
        const today = dayKey()
        const liveInvites = await tx
          .select({ token: inviteLinks.token, expiresOn: inviteLinks.expiresOn })
          .from(inviteLinks)
          .where(
            and(
              eq(inviteLinks.kind, 'admin'),
              eq(inviteLinks.email, adminEmail),
              isNull(inviteLinks.revokedAt),
              isNull(inviteLinks.usedAt)
            )
          )
          .orderBy(desc(inviteLinks.createdAt))
        const existing = liveInvites.find((inv) => inv.expiresOn === null || inv.expiresOn >= today)
        if (existing) {
          seededAdminInvite = { email: adminEmail, token: existing.token }
          logger.info(`Reusing existing active admin invite for ${adminEmail}.`)
        } else {
          const [createdInvite] = await tx
            .insert(inviteLinks)
            .values({
              token: newInviteToken(),
              kind: 'admin',
              classId: null,
              email: adminEmail,
              label: 'App admin invite',
              expiresOn: null,
            })
            .returning({ token: inviteLinks.token })
          seededAdminInvite = { email: adminEmail, token: createdInvite.token }
          logger.info(`Created standalone admin invite for ${adminEmail}.`)
        }
      }
    }

    const email = Env.SEED_MODERATOR_EMAIL?.toLowerCase()
    if (!email) {
      logger.info('No moderator seeded: set SEED_MODERATOR_EMAIL in server/.env and run this again.')
      return seededAdminInvite
    }
    // Google fills in the real name and photo at the first sign-in.
    await tx.insert(users).values({ email, fullName: email.split('@')[0] }).onConflictDoNothing()
    const [user] = await tx.select().from(users).where(eq(users.email, email))
    const [group] = await tx
      .select()
      .from(studyGroups)
      .where(and(eq(studyGroups.classId, klass.id), eq(studyGroups.name, 'Study group 1')))
    const [joined] = await tx
      .insert(classMembers)
      .values({ userId: user.id, classId: klass.id, role: 'moderator', studyGroupId: group?.id })
      .onConflictDoNothing()
      .returning()
    logger.info(joined ? 'Added the class moderator to Study group 1.' : 'The moderator is already in a class.')
    return seededAdminInvite
  })

  if (adminInvite) {
    const { email, token } = adminInvite
    logger.info(`Admin invite link (${email}): ${Env.FRONTEND_URL}/join/${token}`)
  }
}

seed()
  .catch((error: unknown) => {
    logger.error('Seeding failed:', error)
    process.exitCode = 1
  })
  .finally(() => void closeDbConnection())
