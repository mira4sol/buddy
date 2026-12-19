import { api } from '#/lib/api'
import type { BoardPeriod, BoardSort, GroupStanding, QuietClassmate, RankRow, StarReader } from '#/types/api'

export const getLeaderboard = (sort: BoardSort, period: BoardPeriod) =>
  api.get<Array<RankRow>>(`/leaderboard?${new URLSearchParams({ sort, period })}`)
export const getGroupBoard = () => api.get<Array<GroupStanding>>('/leaderboard/groups')
export const getStarReaders = () => api.get<Array<StarReader>>('/leaderboard/stars')
export const getQuietClassmates = () => api.get<Array<QuietClassmate>>('/classmates/quiet')
export const nudge = (userId: string) => api.post(`/classmates/${userId}/nudge`)
