import { useState } from 'react'
import type { CourseStatus, CourseSummary } from '#/hooks/study/useTerm'

export type CourseFilter = 'all' | CourseStatus

const labels: Record<CourseFilter, string> = { all: 'All', behind: 'Behind', due: 'Due', done: 'Done' }

/** Filter tabs for the Courses page, each labelled with its count. */
export const useCourseFilter = (summaries: Array<CourseSummary>) => {
  const [filter, setFilter] = useState<CourseFilter>('all')
  const count = (f: CourseFilter) => (f === 'all' ? summaries.length : summaries.filter((s) => s.status === f).length)
  const options = (Object.keys(labels) as Array<CourseFilter>).map((value) => ({
    value,
    label: `${labels[value]} ${count(value)}`,
  }))
  const visible = filter === 'all' ? summaries : summaries.filter((s) => s.status === filter)
  return { filter, setFilter, options, visible }
}
