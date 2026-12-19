import { createFileRoute } from '@tanstack/react-router'
import { feedQueries } from '#/hooks/feed/queries'
import { FeedPage } from '#/pages/feed/FeedPage'

export const Route = createFileRoute('/_app/feed')({
  loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(feedQueries.posts('class')),
  component: FeedPage,
})
