import { queryOptions } from '@tanstack/react-query'
import { getCourses, getProgress } from '#/services/study.service'

export const studyQueries = {
  all: () => ['study'] as const,
  courses: () =>
    queryOptions({ queryKey: [...studyQueries.all(), 'courses'], queryFn: getCourses, staleTime: 5 * 60_000 }),
  progress: () => queryOptions({ queryKey: [...studyQueries.all(), 'progress'], queryFn: getProgress }),
}
