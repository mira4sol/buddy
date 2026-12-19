import { z } from 'zod'

/** Trimmed text with inner runs of spaces collapsed. */
export const cleanText = (min: number, max: number, message?: string) =>
  z
    .string()
    .transform((value) => value.trim().replace(/\s+/g, ' '))
    .pipe(z.string().min(min, message).max(max, message))

/** A path made only of ids, e.g. idParams('classId', 'groupId'). */
export const idParams = <K extends string>(...names: Array<K>) =>
  z.object(Object.fromEntries(names.map((name) => [name, z.uuid()])) as Record<K, z.ZodUUID>)

export const daySchema = z.iso.date('Use a date like 2026-11-16')
export const xpSchema = z.number().int().min(0).max(10_000)
