// Everything about levels, coins, stars and badges is computed from ticks and
// the XP ledger; only the rules live here.

export const DEFAULT_WEEKS = 12
export const DAYS_IN_SESSION = 30 * 7

/** One coin for every 10 XP. */
export const coinsFor = (xp: number) => Math.floor(xp / 10)

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000, ... */
export const xpForLevel = (level: number) => 50 * level * (level - 1)

export const levelFor = (xp: number) => {
  let level = 1
  while (xp >= xpForLevel(level + 1)) level += 1
  return { level, levelXp: xpForLevel(level), nextLevelXp: xpForLevel(level + 1) }
}

export const STAR_LEVELS = ['Fresher', 'Reader', 'Scholar', 'Bookworm', 'Legend'] as const
/** Star points (0..100) each level starts at. */
const STAR_POINTS = [0, 15, 35, 60, 85] as const

export type StudyStats = {
  lecturesDone: number
  lecturesTotal: number
  assessmentsDone: number
  assessmentsTotal: number
  /** Course-weeks finished, and how many of those by the end of their teaching week. */
  weeksDone: number
  weeksOnTime: number
  /** Course-weeks of the weeks taught so far. */
  weeksDue: number
  /** Distinct days with a tick in the last 28 days. */
  daysLast28: number
  bestStreak: number
  currentStreak: number
  /** Distinct Lagos days the student checked in or ticked an item. */
  activeDays: Array<string>
  /** Ticks between 22:00 and 04:59, and 05:00 and 08:59. */
  nightTicks: number
  earlyTicks: number
  ticks: number
}

const share = (part: number, whole: number) => (whole > 0 ? Math.min(1, part / whole) : 0)

const readerType = (s: StudyStats) => {
  if (s.ticks === 0) return { type: 'New reader', typeDetail: 'Tick your first lecture to find your reading style' }
  if (share(s.nightTicks, s.ticks) >= 0.4) return { type: 'Night Owl', typeDetail: 'You finish a lot of your reading after 10 pm' }
  if (share(s.earlyTicks, s.ticks) >= 0.4) return { type: 'Early Bird', typeDetail: 'You finish a lot of your reading before 9 am' }
  return { type: 'Steady Reader', typeDetail: 'You read at all hours of the day' }
}

/** The reader-stars tier and what it is made of. */
export const starsFor = (s: StudyStats) => {
  const factors = [
    { label: 'Course progress', detail: `${s.lecturesDone} of ${s.lecturesTotal} lectures`, pct: share(s.lecturesDone, s.lecturesTotal), weight: 40 },
    { label: 'Weeks finished on time', detail: `${s.weeksOnTime} of ${s.weeksDue} so far`, pct: share(s.weeksOnTime, s.weeksDue), weight: 20 },
    { label: 'Assessments', detail: `${s.assessmentsDone} of ${s.assessmentsTotal} done`, pct: share(s.assessmentsDone, s.assessmentsTotal), weight: 15 },
    // Five study days a week for four weeks fills the bar.
    { label: 'Study days', detail: `${s.daysLast28} in the last 4 weeks`, pct: share(s.daysLast28, 20), weight: 15 },
    { label: 'Best streak', detail: `${s.bestStreak} ${s.bestStreak === 1 ? 'day' : 'days'}`, pct: share(s.bestStreak, 21), weight: 10 },
  ]
  const points = Math.round(factors.reduce((sum, f) => sum + f.pct * f.weight, 0))
  const level = STAR_POINTS.filter((from) => points >= from).length
  const from = STAR_POINTS[level - 1]
  const to = level < STAR_POINTS.length ? STAR_POINTS[level] : 100
  return {
    points,
    level,
    title: STAR_LEVELS[level - 1],
    next: level < STAR_LEVELS.length ? STAR_LEVELS[level] : null,
    pointsToNext: Math.max(0, to - points),
    pct: share(points - from, to - from),
    ...readerType(s),
    factors: factors.map(({ label, detail, pct }) => ({ label, detail, pct })),
  }
}

/** Badges and whether the student has earned them. */
export const badgesFor = (s: StudyStats, extra: { notes: number; weeklyRank: number | null }) => [
  { id: 'rocket', name: 'Lift-off', sub: 'First week finished', earned: s.weeksDone >= 1 },
  { id: 'fire', name: 'On Fire', sub: '7-day streak', earned: s.bestStreak >= 7 },
  { id: 'book', name: 'Bookworm', sub: '50 lectures done', earned: s.lecturesDone >= 50 },
  { id: 'owl', name: 'Night Owl', sub: '10 ticks after 10 pm', earned: s.nightTicks >= 10 },
  { id: 'trophy', name: 'Top 3', sub: 'In this week’s top 3', earned: extra.weeklyRank !== null && extra.weeklyRank <= 3 },
  { id: 'radio', name: 'Broadcaster', sub: '10 notes shared', earned: extra.notes >= 10 },
]
