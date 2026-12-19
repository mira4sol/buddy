import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { useToastStore } from '#/store/useToastStore'
import { ApiError } from './api'

const isSignedOut = (error: unknown) => error instanceof ApiError && error.status === 401

/** A full page load, so nothing of the last person's data stays in memory. */
export const leaveToLogin = () => window.location.assign('/login')

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // The first /me is checked by the route guards; anything later means the session ended.
    onError: (error, query) => {
      if (isSignedOut(error) && (query.queryKey[0] !== 'me' || query.state.data !== undefined)) leaveToLogin()
    },
  }),
  mutationCache: new MutationCache({
    onError: (error) => {
      if (isSignedOut(error)) leaveToLogin()
      else useToastStore.getState().show({ title: error.message })
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Only connection and server trouble is worth a second try.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})
