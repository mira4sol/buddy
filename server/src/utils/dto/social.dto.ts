import { z } from 'zod'

const body = (max: number) => z.string().trim().min(1, 'Write something first').max(max)

export const noteSchema = z.object({ body: body(2000) })
export const replySchema = z.object({ body: body(1000) })
export const feedQuery = z.object({
  scope: z.enum(['class', 'group']).default('class'),
  cursor: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})
export const boardQuery = z.object({
  sort: z.enum(['xp', 'week']).default('xp'),
  period: z.enum(['week', 'all']).default('week'),
})
export const searchQuery = z.object({ q: z.string().trim().min(2).max(80) })
