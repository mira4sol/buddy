/**
 * Any common way of writing a WhatsApp number -> "+2348031234567", or null.
 * The server applies the same rule (server/src/utils/dto/people.dto.ts).
 */
export const toE164 = (value: string): string | null => {
  let compact = value.replace(/[\s().-]/g, '').replace(/^00/, '+')
  if (/^0\d{10}$/.test(compact)) compact = `+234${compact.slice(1)}`
  else if (/^234\d{10}$/.test(compact)) compact = `+${compact}`
  else compact = compact.replace(/^\+2340/, '+234')
  const valid = compact.startsWith('+234') ? /^\+234[789][01]\d{8}$/ : /^\+[1-9]\d{7,14}$/
  return valid.test(compact) ? compact : null
}

/** "+2348031234567" -> "+234 803 123 4567"; other countries stay as they are. */
export const formatWhatsapp = (e164: string) => e164.replace(/^(\+234)(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4')
