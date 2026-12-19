import { z } from 'zod'
import { courseKind, lectureKind } from '@/db/schema'
import { cleanText, xpSchema } from './common.dto'

export const courseSchema = z.object({
  code: cleanText(1, 20)
    .transform((code) => code.toUpperCase())
    .pipe(z.string().regex(/^(MIVA-)?[A-Z]{2,5} ?\d{3}[A-Z]?$/, 'Use a course code like MTH 102')),
  title: cleanText(3, 160, 'Give the course its full title'),
  units: z.number().int().min(1).max(6),
  kind: z.enum(courseKind.enumValues),
})
export type CourseInput = z.output<typeof courseSchema>

const link = z.url({ protocol: /^https?$/, message: 'Use a full https:// link' }).max(2000).nullable()
const id = z.uuid().optional()

export const weekSchema = z
  .object({
    title: cleanText(1, 200, 'Every week needs a title'),
    xp: xpSchema.nullable(),
    lectures: z
      .array(
        z.object({
          id,
          title: cleanText(1, 300, 'Every lecture needs a topic').nullable(),
          kind: z.enum(lectureKind.enumValues),
          url: link,
          pdfUrl: link,
          pdfFileUrl: link,
        })
      )
      .min(1)
      .max(8),
    assessments: z
      .array(z.object({ id, title: cleanText(1, 160, 'Give the assessment a name'), url: link, xp: xpSchema.nullable() }))
      .max(4),
  })
  .refine(({ lectures }) => lectures.length === 1 || lectures.every((l) => l.title !== null), {
    path: ['lectures'],
    message: 'Every lecture needs a topic',
  })
export type WeekInput = z.output<typeof weekSchema>

export const weekParams = z.object({
  classId: z.uuid(),
  courseId: z.uuid(),
  week: z.coerce.number().int().min(1).max(20),
})
