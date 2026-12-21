import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { getPosts, getReplies } from '#/services/feed.service'
import type { FeedFilter, FeedScope } from '#/types/api'

export const feedQueries = {
  all: () => ['feed'] as const,
  lists: () => [...feedQueries.all(), 'posts'] as const,
  posts: (scope: FeedScope, filter: FeedFilter = 'all', courseId: string | null = null) =>
    infiniteQueryOptions({
      queryKey: [...feedQueries.lists(), scope, filter, courseId],
      queryFn: ({ pageParam }) => getPosts({ scope, filter, courseId }, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    }),
  replies: (postId: string) =>
    queryOptions({ queryKey: [...feedQueries.all(), 'replies', postId], queryFn: () => getReplies(postId) }),
}
