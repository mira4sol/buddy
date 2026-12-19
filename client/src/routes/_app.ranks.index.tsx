import { createFileRoute } from '@tanstack/react-router'
import { ranksQueries } from '#/hooks/ranks/queries'
import { RanksPage } from '#/pages/ranks/RanksPage'

export const Route = createFileRoute('/_app/ranks/')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(ranksQueries.board('xp', 'week')),
      queryClient.ensureQueryData(ranksQueries.groups()),
      queryClient.ensureQueryData(ranksQueries.quiet()),
    ]),
  component: RanksPage,
})
