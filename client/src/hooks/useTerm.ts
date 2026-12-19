import { lectureKey, term } from '#/lib/sample-courses'
import { streaks, termWeek } from '#/lib/date'
import { weekItems } from '#/lib/lectures'
import { useMyCourses } from '#/store/useCatalogStore'
import { useCourseStore } from '#/store/useCourseStore'
import { useToday } from './useToday'
import type { Course, CourseDoneLectures, CourseDoneWeeks } from '#/types/study'

export type CourseStatus = 'done' | 'due' | 'behind'

export type CourseSummary = {
  course: Course
  /** Ticked lectures ("5.2" -> day ticked). */
  lectures: CourseDoneLectures
  /** Weeks with every lecture ticked (week -> day the last one was ticked). */
  done: CourseDoneWeeks
  doneCount: number
  /** Share of all lectures ticked. */
  pct: number
  /** This teaching week is done. */
  currentDone: boolean
  /** Past weeks still not done. */
  behindBy: number
  status: CourseStatus
  /** The first week not done yet (null when the course is finished). */
  nextWeek: number | null
}

/** Lectures ticked in one week of a course. */
export const lecturesDoneIn = (summary: CourseSummary, week: number) =>
  weekItems(summary.course.weeks[week - 1]).filter((_, l) => lectureKey(week, l + 1) in summary.lectures).length

const summarise = (course: Course, lectures: CourseDoneLectures, currentWeek: number): CourseSummary => {
  const done: CourseDoneWeeks = {}
  let lecturesDone = 0
  let lecturesTotal = 0
  course.weeks.forEach((w, i) => {
    const titles = weekItems(w)
    const week = i + 1
    const days = titles.flatMap((_, l) => {
      const key = lectureKey(week, l + 1)
      return key in lectures ? [lectures[key]] : []
    })
    lecturesDone += days.length
    lecturesTotal += titles.length
    if (days.length === titles.length) done[week] = days.sort().at(-1) ?? ''
  })
  const weekNumbers = course.weeks.map((_, i) => i + 1)
  const doneCount = weekNumbers.filter((w) => w in done).length
  const behindBy = weekNumbers.filter((w) => w < currentWeek && !(w in done)).length
  const status: CourseStatus = behindBy > 0 ? 'behind' : currentWeek in done ? 'done' : 'due'
  return {
    course,
    lectures,
    done,
    doneCount,
    currentDone: currentWeek in done,
    pct: lecturesTotal ? lecturesDone / lecturesTotal : 0,
    behindBy,
    status,
    nextWeek: weekNumbers.find((w) => !(w in done)) ?? null,
  }
}

const urgency: Record<CourseStatus, number> = { behind: 0, due: 1, done: 2 }

/** Behind first (most weeks behind on top), then due this week, then done. */
const byUrgency = (a: CourseSummary, b: CourseSummary) =>
  urgency[a.status] - urgency[b.status] || b.behindBy - a.behindBy

/** Where the student is this semester: teaching week, every course's progress, streak. */
export const useTerm = () => {
  const today = useToday()
  const done = useCourseStore((s) => s.done)
  const studyDays = useCourseStore((s) => s.studyDays)
  const courses = useMyCourses()

  const currentWeek = Math.min(term.weeks, Math.max(1, termWeek(term.startDay, today)))
  const summaries = courses
    .map((course) => summarise(course, done[course.id] ?? {}, currentWeek))
    .sort(byUrgency)

  const activeDays = new Set(studyDays)
  for (const lectures of Object.values(done)) {
    for (const day of Object.values(lectures)) activeDays.add(day)
  }

  const weeksDone = summaries.reduce((sum, s) => sum + s.doneCount, 0)
  const weeksTotal = courses.length * term.weeks

  return {
    today,
    currentWeek,
    summaries,
    activeDays,
    streak: streaks(activeDays, today),
    doneThisWeek: summaries.filter((s) => s.currentDone).length,
    weeksDone,
    weeksTotal,
    termPct: weeksTotal ? weeksDone / weeksTotal : 0,
    totalUnits: courses.reduce((sum, c) => sum + c.units, 0),
  }
}
