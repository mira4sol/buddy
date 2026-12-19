// "Today" and greetings are always computed in the campus time zone.
export const CAMPUS_TIME_ZONE = 'Africa/Lagos'

const dayFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMPUS_TIME_ZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: CAMPUS_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
})

const hourFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: CAMPUS_TIME_ZONE,
  hour: 'numeric',
  hourCycle: 'h23',
})

/** "Sunday, 13 December" */
export const formatDay = (date: Date) => {
  const parts = dayFormat.formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ''
  return `${get('weekday')}, ${get('day')} ${get('month')}`
}

/** "7:42 PM" */
export const formatTime = (date: Date) => timeFormat.format(date)

export const greeting = (date: Date) => {
  const hour = Number(hourFormat.format(date))
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export const formatNumber = (n: number) => n.toLocaleString('en-US')

export const percent = (pct: number) => `${Math.round(pct * 100)}%`

// ---- Day keys: "YYYY-MM-DD" for a calendar day in the campus time zone ----

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAMPUS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The Lagos calendar day a moment falls on, e.g. "2026-12-19". */
export const dayKey = (date: Date) => dayKeyFormat.format(date)

const keyToUtc = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

const utcToKey = (ms: number) => new Date(ms).toISOString().slice(0, 10)

const DAY_MS = 86_400_000

export const addDays = (key: string, days: number) =>
  utcToKey(keyToUtc(key) + days * DAY_MS)

export const daysBetween = (from: string, to: string) =>
  Math.round((keyToUtc(to) - keyToUtc(from)) / DAY_MS)

/** 0 = Monday … 6 = Sunday. */
export const weekdayIndex = (key: string) => (new Date(keyToUtc(key)).getUTCDay() + 6) % 7

export const dayOfMonth = (key: string) => Number(key.slice(8, 10))

/** Teaching week a day falls in (1-based; 0 before the term starts). */
export const termWeek = (termStart: string, key: string) => {
  const diff = daysBetween(termStart, key)
  return diff < 0 ? 0 : Math.floor(diff / 7) + 1
}

const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "December 2026" for a day key. */
export const formatMonth = (key: string) => monthFormat.format(new Date(keyToUtc(key)))

const shortDayFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "3 Dec" for a day key. */
export const formatShortDay = (key: string) => shortDayFormat.format(new Date(keyToUtc(key)))

/** "today", "yesterday", "5d ago", "3w ago" between two day keys. */
export const formatDaysAgo = (key: string, today: string) => {
  const days = daysBetween(key, today)
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  if (days < 14) return `${days}d ago`
  return `${Math.floor(days / 7)}w ago`
}

/** "just now", "12m ago", "3h ago", then the day: for feed posts and notifications. */
export const formatAgo = (iso: string, now: Date) => {
  const minutes = Math.floor((now.getTime() - Date.parse(iso)) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`
  return formatDaysAgo(dayKey(new Date(iso)), dayKey(now))
}
