import { z } from 'zod'
import { classRole } from '@/db/schema'

const PHONE_ERROR = 'Enter a WhatsApp number like 0803 123 4567, or +44… for other countries'

/**
 * Any common way of writing a number -> E.164. Nigerian numbers may be local
 * ("0803 123 4567") or start with 234; other countries need the "+".
 */
export const whatsappSchema = z
  .string()
  .transform((value) => {
    const compact = value.replace(/[\s().-]/g, '').replace(/^00/, '+')
    if (/^0\d{10}$/.test(compact)) return `+234${compact.slice(1)}`
    if (/^234\d{10}$/.test(compact)) return `+${compact}`
    return compact.replace(/^\+2340/, '+234')
  })
  .refine((e164) => (e164.startsWith('+234') ? /^\+234[789][01]\d{8}$/ : /^\+[1-9]\d{7,14}$/).test(e164), PHONE_ERROR)

export const setupSchema = z.object({ whatsapp: whatsappSchema, groupId: z.uuid().nullable() })
export const profileSchema = z.object({ whatsapp: whatsappSchema })
export const roleSchema = z.object({ role: z.enum(classRole.enumValues) })
export const memberGroupSchema = z.object({ groupId: z.uuid().nullable() })
