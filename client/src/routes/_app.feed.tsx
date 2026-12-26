import { createFileRoute } from '@tanstack/react-router'
import { feedQueries } from '#/hooks/feed/queries'
import { studyQueries } from '#/hooks/study/queries'
import { FeedPage } from '#/pages/feed/FeedPage'
import { isFeedFilter } from '#/pages/feed/postMeta'
import type { FeedFilter } from '#/types/api'

type FeedSearch = { post?: string; filter?: FeedFilter }

const FeedRoute = () => {
  const { post, filter = 'all' } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <FeedPage
      filter={filter}
      onFilterChange={(next) =>
        void navigate({ search: { post, filter: next === 'all' ? undefined : next }, replace: true, resetScroll: false })
      }
      focusedPostId={post}
    />
  )
}

export const Route = createFileRoute('/_app/feed')({
  validateSearch: (search): FeedSearch => ({
    post: typeof search.post === 'string' ? search.post : undefined,
    filter: isFeedFilter(search.filter) ? search.filter : undefined,
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureInfiniteQueryData(feedQueries.posts('class')),
      context.queryClient.ensureQueryData(studyQueries.courses()),
    ]),
  component: FeedRoute,
})
