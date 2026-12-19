import { semester } from '#/lib/sample-data'
import { useStudyStore } from '#/store/useStudyStore'

/** Items marked done this semester, including the one marked in this session. */
export const useSemesterProgress = () => {
  const marked = useStudyStore((s) => s.marked)
  const done = semester.doneItems + (marked ? 1 : 0)
  return { done, pct: done / semester.totalItems }
}
