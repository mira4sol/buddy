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

/** 2538 -> "42:18" */
export const formatClock = (totalSecs: number) => {
  const mins = String(Math.floor(totalSecs / 60)).padStart(2, '0')
  const secs = String(totalSecs % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

/** 6 -> "0:06" */
export const formatClipLength = (secs: number) =>
  `0:${String(secs).padStart(2, '0')}`

export const formatNumber = (n: number) => n.toLocaleString('en-US')

export const percent = (pct: number) => `${Math.round(pct * 100)}%`
