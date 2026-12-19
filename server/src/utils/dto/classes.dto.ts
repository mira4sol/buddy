import { z } from 'zod'
import { cleanText, daySchema, xpSchema } from './common.dto'

const sessionSchema = z
  .string()
  .regex(/^\d{4}\/\d{4}$/, 'Write the session like 2026/2027')
  .refine((value) => Number(value.slice(5)) === Number(value.slice(0, 4)) + 1, 'A session spans two years, like 2026/2027')

export const academicCalendarSchema = z
  .object({
    name: cleanText(3, 80, 'Give the academic calendar a name of 3 to 80 characters'),
    semester: z.number().int().min(1).max(2),
    session: sessionSchema,
    startsOn: daySchema,
    endsOn: daySchema,
    weeks: z.number().int().min(1).max(20).default(12),
  })
  .refine((cal) => cal.endsOn > cal.startsOn, {
    path: ['endsOn'],
    message: 'End date must be after start date',
  })

export const termSchema = z.object({
  level: z.number().int().min(100).max(900).multipleOf(100, 'Use a level like 100 or 200'),
  calendarId: z.uuid('Pick an academic calendar'),
})

export const xpSettingsSchema = z.object({ weekXp: xpSchema, assessmentXp: xpSchema, dailyLoginXp: xpSchema })

export const newGroupSchema = z.object({ name: cleanText(2, 40).optional() })
export const groupSchema = z.object({ name: cleanText(2, 40, 'Use 2 to 40 characters') })

export const inviteSchema = z.object({
  label: cleanText(3, 60, 'Give the link a name of 3 to 60 characters'),
  expiresOn: daySchema.nullable(),
})

export const adminInviteSchema = inviteSchema.extend({
  email: z.email('Enter a valid email address').transform((value) => value.trim().toLowerCase()),
})

const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/

const emailDomainSchema = z.preprocess(
  (value) => {
    if (typeof value !== 'string') return value
    const normalized = value.trim().replace(/^@+/, '').toLowerCase()
    return normalized === '' ? null : normalized
  },
  z
    .string()
    .regex(DOMAIN_RE, 'Use a valid domain like miva.edu.ng')
    .nullable()
)

export const universitySchema = z
  .object({
    name: cleanText(3, 120, 'Use the university’s full name'),
    emailDomain: emailDomainSchema.default(null),
    strictDomain: z.boolean().default(false),
  })
  .refine((u) => !u.strictDomain || u.emailDomain !== null, {
    path: ['emailDomain'],
    message: 'Add an email domain before turning on strict domain sign-up',
  })

export const schoolSchema = z.object({
  name: cleanText(3, 80, 'Use the school’s full name'),
  universityId: z.uuid().optional(),
})
export const departmentSchema = z.object({
  name: cleanText(2, 80, 'Give the department its name'),
  programme: cleanText(3, 120, 'Add the programme students take'),
})
export const newDepartmentSchema = departmentSchema.extend({ schoolId: z.uuid() })
export const classNameSchema = z.object({ name: cleanText(2, 60, 'Name the class, e.g. May 2026 cohort') })
export const newClassSchema = classNameSchema.extend({ departmentId: z.uuid(), term: termSchema })
