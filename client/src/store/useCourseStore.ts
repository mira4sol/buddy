import { create } from 'zustand'
import { assessmentKey, courses, lectureKey, lectureReward, seedDoneThrough, seedPartial, term } from '#/lib/sample-courses'
import { addDays, dayKey, termWeek } from '#/lib/date'
import { weekItems } from '#/lib/lectures'
import { useStudyStore } from './useStudyStore'
import type { CourseDoneLectures } from '#/types/study'

const today = dayKey(new Date())
const currentWeek = Math.min(term.weeks, Math.max(1, termWeek(term.startDay, today)))

// Sample history: week n's lectures were ticked on the Thursday of week n, and
// the student has read every day for the last 12 days.
const seedDone = Object.fromEntries(
  courses.map((course) => {
    const through = seedDoneThrough[course.id] ?? 0
    const done: CourseDoneLectures = {}
    course.weeks.forEach((w, i) => {
      const week = i + 1
      if (week > through) return
      const day = addDays(term.startDay, (week - 1) * 7 + 3)
      weekItems(w).forEach((_, l) => {
        done[lectureKey(week, l + 1)] = day < today ? day : today
      })
      if (w.assessment) done[assessmentKey(week)] = addDays(day, 2) < today ? addDays(day, 2) : today
    })
    for (const lecture of seedPartial[course.id] ?? []) done[lectureKey(currentWeek, lecture)] = today
    return [course.id, done]
  }),
)

const seedStudyDays = Array.from({ length: 12 }, (_, i) => addDays(today, -i))

type CourseState = {
  /** Per course, which lectures are ticked and when. */
  done: Record<string, CourseDoneLectures>
  /** Days with study activity other than ticking lectures (reading sessions). */
  studyDays: Array<string>
  /** Ticks an item (lectureKey or assessmentKey), or unticks it. Returns the new state. */
  toggleItem: (courseId: string, key: string) => 'done' | 'undone'
}

export const useCourseStore = create<CourseState>()((set, get) => ({
  done: seedDone,
  studyDays: seedStudyDays,
  toggleItem: (courseId, key) => {
    const current = get().done[courseId] ?? {}
    const wasDone = key in current
    const next = { ...current }
    if (wasDone) delete next[key]
    else next[key] = dayKey(new Date())
    set((s) => ({ done: { ...s.done, [courseId]: next } }))
    const sign = wasDone ? -1 : 1
    useStudyStore.getState().reward(sign * lectureReward.xp, sign * lectureReward.coins)
    return wasDone ? 'undone' : 'done'
  },
}))
