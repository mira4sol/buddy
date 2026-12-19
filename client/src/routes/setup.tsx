import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireMe } from '#/lib/guards'
import { meQueries } from '#/hooks/me/queries'
import { SetupPage } from '#/pages/auth/SetupPage'

export const Route = createFileRoute('/setup')({
  beforeLoad: async ({ context }) => {
    const me = await requireMe(context.queryClient)
    if (!me.needsSetup) throw redirect({ to: '/' })
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(meQueries.setup()),
  component: SetupPage,
})
