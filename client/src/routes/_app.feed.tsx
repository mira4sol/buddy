import { createFileRoute } from '@tanstack/react-router'
import { feedQueries } from '#/hooks/feed/queries'
import { studyQueries } from '#/hooks/study/queries'
import { FeedPage } from '#/pages/feed/FeedPage'

const FeedRoute = () => <FeedPage focusedPostId={Route.useSearch().post} />

export const Route = createFileRoute('/_app/feed')({
  validateSearch: (search): { post?: string } => (typeof search.post === 'string' ? { post: search.post } : {}),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureInfiniteQueryData(feedQueries.posts('class')),
      context.queryClient.ensureQueryData(studyQueries.courses()),
    ]),
  component: FeedRoute,
})
