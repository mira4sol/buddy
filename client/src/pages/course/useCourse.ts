import { useTerm } from '#/hooks/useTerm'
import type { Course } from '#/types/study'

/** A course's live progress, plus the teaching week, from the shared term view. */
export const useCourse = (course: Course) => {
  const term = useTerm()
  const summary = term.summaries.find((s) => s.course.id === course.id)
  if (!summary) throw new Error(`Course ${course.id} is not in this term`)
  return { summary, currentWeek: term.currentWeek }
}
