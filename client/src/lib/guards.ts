import { redirect } from '@tanstack/react-router'
import { meQueries } from '#/hooks/me/queries'
import { studyQueries } from '#/hooks/study/queries'
import { ApiError } from './api'
import type { QueryClient } from '@tanstack/react-query'

/** The signed-in person, or null. */
export const loadMe = async (queryClient: QueryClient) => {
  try {
    return await queryClient.ensureQueryData(meQueries.me())
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export const requireMe = async (queryClient: QueryClient) => {
  const me = await loadMe(queryClient)
  if (!me) throw redirect({ to: '/login' })
  return me
}

/** What every page built on useTerm needs. */
export const loadTerm = ({ context }: { context: { queryClient: QueryClient } }) =>
  Promise.all([
    context.queryClient.ensureQueryData(studyQueries.courses()),
    context.queryClient.ensureQueryData(studyQueries.progress()),
  ])
