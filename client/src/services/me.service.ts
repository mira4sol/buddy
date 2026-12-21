import { api } from '#/lib/api'
import type { Me, MyStats, Notification, SearchResults, StudyGroup, UserProfile } from '#/types/api'

export const getMe = () => api.get<Me>('/me')
export const updateMe = (input: { whatsapp: string }) => api.patch<{ whatsapp: string }>('/me', input)
export const getSetup = () => api.get<{ groups: Array<StudyGroup> }>('/me/setup')
export const finishSetup = (input: { whatsapp: string; groupId: string | null }) => api.post('/me/setup', input)
export const getStats = () => api.get<MyStats>('/me/stats')
export const getUserProfile = (userId: string) => api.get<UserProfile>(`/users/${userId}/profile`)
export const getNotifications = () => api.get<Array<Notification>>('/me/notifications')
export const readNotifications = () => api.post('/me/notifications/read')
export const search = (q: string) => api.get<SearchResults>(`/search?${new URLSearchParams({ q })}`)
