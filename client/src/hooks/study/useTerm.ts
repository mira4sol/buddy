import { useSuspenseQueries } from '@tanstack/react-query'
import { useMyClass, useMyStats } from '#/hooks/me/useMe'
import { useToday } from '#/hooks/useToday'
import { studyQueries } from './queries'
import type { Course, CourseWeek, Ticks } from '#/types/api'

export type CourseStatus = 'done' | 'due' | 'behind'

export type CourseSummary = {
  course: Course
  ticks: Ticks
  /** Finished weeks (week -> day the last lecture was ticked). */
  done: Partial<Record<number, string>>
  doneCount: number
  /** Share of all lectures ticked. */
  pct: number
  /** This teaching week is finished. */
  currentDone: boolean
  /** Earlier weeks still not finished. */
  behindBy: number
  status: CourseStatus
  /** The first week left to read (null when there is none). */
  nextWeek: number | null
}

/** A week counts once a rep or moderator has given it a title. */
export const isReady = (week: CourseWeek) => week.title !== null

export const tickedIn = (week: CourseWeek, ticks: Ticks) => week.lectures.filter((l) => l.id in ticks).length

const summarise = (course: Course, ticks: Ticks, currentWeek: number): CourseSummary => {
  const ready = course.weeks.filter(isReady)
  const done: CourseSummary['done'] = {}
  for (const week of ready) {
    if (tickedIn(week, ticks) === week.lectures.length) done[week.week] = week.lectures.map((l) => ticks[l.id]).sort().at(-1)
  }
  const open = ready.filter((w) => !(w.week in done)).map((w) => w.week)
  const behindBy = currentWeek > 0 ? open.filter((w) => w < currentWeek).length : 0
  const lectures = course.weeks.flatMap((w) => w.lectures)
  return {
    course,
    ticks,
    done,
    doneCount: Object.keys(done).length,
    pct: lectures.length ? lectures.filter((l) => l.id in ticks).length / lectures.length : 0,
    currentDone: currentWeek > 0 && currentWeek in done,
    behindBy,
    status: behindBy > 0 ? 'behind' : currentWeek > 0 && open.includes(currentWeek) ? 'due' : 'done',
    nextWeek: open.at(0) ?? null,
  }
}

const urgency: Record<CourseStatus, number> = { behind: 0, due: 1, done: 2 }

/** Behind first (most weeks behind on top), then due this week, then done. */
const byUrgency = (a: CourseSummary, b: CourseSummary) =>
  urgency[a.status] - urgency[b.status] || b.behindBy - a.behindBy

/** Where the student is this semester: teaching week, week read, every course's progress, streak. */
export const useTerm = () => {
  const today = useToday()
  const { term } = useMyClass()
  const { streak, activeDays } = useMyStats()
  const [{ data: courses }, { data: progress }] = useSuspenseQueries({
    queries: [studyQueries.courses(), studyQueries.progress()],
  })
  const { currentWeek } = term
  const summaries = courses.map((course) => summarise(course, progress.ticks, currentWeek)).sort(byUrgency)
  const weeksDone = summaries.reduce((sum, s) => sum + s.doneCount, 0)
  const weeksTotal = courses.length * term.weeks
  return {
    ...term,
    today,
    summaries,
    /** Every course is read up to this week. */
    readWeek: progress.readWeek,
    activeDays: new Set([...activeDays, ...Object.values(progress.ticks)]),
    streak,
    weeksDone,
    weeksTotal,
    termPct: weeksTotal ? weeksDone / weeksTotal : 0,
    totalUnits: courses.reduce((sum, c) => sum + c.units, 0),
  }
}

export type TermView = ReturnType<typeof useTerm>
