import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { getPosts, getReplies } from '#/services/feed.service'
import type { FeedScope } from '#/types/api'

export const feedQueries = {
  all: () => ['feed'] as const,
  lists: () => [...feedQueries.all(), 'posts'] as const,
  posts: (scope: FeedScope) =>
    infiniteQueryOptions({
      queryKey: [...feedQueries.lists(), scope],
      queryFn: ({ pageParam }) => getPosts(scope, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (last) => last.nextCursor,
    }),
  replies: (postId: string) =>
    queryOptions({ queryKey: [...feedQueries.all(), 'replies', postId], queryFn: () => getReplies(postId) }),
}
