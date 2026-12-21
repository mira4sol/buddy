import { queryOptions } from '@tanstack/react-query'
import { getMe, getNotifications, getSetup, getStats, getUserProfile, search } from '#/services/me.service'

export const meQueries = {
  all: () => ['me'] as const,
  me: () => queryOptions({ queryKey: [...meQueries.all(), 'self'], queryFn: getMe, staleTime: 60_000 }),
  stats: () => queryOptions({ queryKey: [...meQueries.all(), 'stats'], queryFn: getStats }),
  setup: () => queryOptions({ queryKey: [...meQueries.all(), 'setup'], queryFn: getSetup }),
  userProfile: (userId: string) =>
    queryOptions({ queryKey: ['users', userId, 'profile'], queryFn: () => getUserProfile(userId) }),
  notifications: () =>
    queryOptions({ queryKey: [...meQueries.all(), 'notifications'], queryFn: getNotifications, staleTime: 0 }),
  search: (q: string) =>
    queryOptions({ queryKey: ['search', q], queryFn: () => search(q), enabled: q.length >= 2 }),
}
