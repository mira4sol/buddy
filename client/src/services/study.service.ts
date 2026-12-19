import { api } from '#/lib/api'
import type { Course, Progress, TickResult } from '#/types/api'

export const getCourses = () => api.get<Array<Course>>('/courses')
export const getProgress = () => api.get<Progress>('/progress')
export const setTick = (itemId: string, done: boolean) =>
  done ? api.put<TickResult>(`/progress/${itemId}`) : api.delete<TickResult>(`/progress/${itemId}`)
