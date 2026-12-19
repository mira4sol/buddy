import { queryOptions } from '@tanstack/react-query'
import { getGroupBoard, getLeaderboard, getQuietClassmates, getStarReaders } from '#/services/ranks.service'
import type { BoardPeriod, BoardSort } from '#/types/api'

export const ranksQueries = {
  all: () => ['ranks'] as const,
  board: (sort: BoardSort, period: BoardPeriod) =>
    queryOptions({ queryKey: [...ranksQueries.all(), 'board', sort, period], queryFn: () => getLeaderboard(sort, period) }),
  groups: () => queryOptions({ queryKey: [...ranksQueries.all(), 'groups'], queryFn: getGroupBoard }),
  stars: () => queryOptions({ queryKey: [...ranksQueries.all(), 'stars'], queryFn: getStarReaders }),
  quiet: () => queryOptions({ queryKey: [...ranksQueries.all(), 'quiet'], queryFn: getQuietClassmates }),
}
