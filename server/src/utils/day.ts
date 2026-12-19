// Day keys: "YYYY-MM-DD" for a calendar day in the campus time zone. "Today",
// weeks and streaks are always computed here, never from the server's clock zone.
export const CAMPUS_TIME_ZONE = 'Africa/Lagos'
const DAY_MS = 86_400_000

const keyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: CAMPUS_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The Lagos calendar day a moment falls on. */
export const dayKey = (date: Date = new Date()) => keyFormat.format(date)

const toUtc = (key: string) => Date.parse(`${key}T00:00:00Z`)

export const addDays = (key: string, days: number) => new Date(toUtc(key) + days * DAY_MS).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS)

/** The Monday of the week a day is in. */
export const weekStart = (key: string) => addDays(key, -((new Date(toUtc(key)).getUTCDay() + 6) % 7))

/** Teaching week a day falls in: 0 before startsOn, otherwise 1..weeks. */
export const teachingWeek = (startsOn: string, weeks: number, today: string) => {
  const diff = daysBetween(startsOn, today)
  if (diff < 0) return 0
  return Math.min(weeks, Math.floor(diff / 7) + 1)
}

export type CalendarStatus = 'upcoming' | 'current' | 'past'

/** Whether a calendar window hasn't started yet, is currently running, or has ended. */
export const calendarStatus = (startsOn: string, endsOn: string, today: string): CalendarStatus => {
  if (today < startsOn) return 'upcoming'
  if (today > endsOn) return 'past'
  return 'current'
}

/** Current and longest run of consecutive days; a run still counts until the end of the next day. */
export const streaks = (days: ReadonlyArray<string>, today: string) => {
  const set = new Set(days)
  let current = 0
  let cursor = set.has(today) ? today : addDays(today, -1)
  while (set.has(cursor)) {
    current += 1
    cursor = addDays(cursor, -1)
  }
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const key of [...set].sort()) {
    run = previous !== null && daysBetween(previous, key) === 1 ? run + 1 : 1
    best = Math.max(best, run)
    previous = key
  }
  return { current, best }
}
