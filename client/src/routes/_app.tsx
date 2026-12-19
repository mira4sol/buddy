import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireMe } from '#/lib/guards'
import { meQueries } from '#/hooks/me/queries'
import { AppShell } from '#/components/layout/AppShell'
import { SplashScreen } from '#/components/layout/SplashScreen'

/** Everything behind sign-in. New students finish the setup page first. */
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context, location }) => {
    const me = await requireMe(context.queryClient)
    if (me.needsSetup) throw redirect({ to: '/setup' })
    // An admin who isn't a student has no Home.
    if (!me.class && me.isAdmin && location.pathname === '/') throw redirect({ to: '/admin' })
    return { me }
  },
  loader: async ({ context }) => {
    if (context.me.class) await context.queryClient.ensureQueryData(meQueries.stats())
  },
  pendingComponent: SplashScreen,
  component: AppShell,
})
