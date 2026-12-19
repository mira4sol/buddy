import { Button } from '#/components/ui/Button'
import { useMe } from '#/hooks/me/useMe'
import { useSignOut } from '#/hooks/me/useSignOut'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { useToastStore } from '#/store/useToastStore'
import { Outlet, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { BottomNav } from './BottomNav'
import { MessageScreen } from './MessageScreen'
import { PdfViewerHost } from './PdfViewerHost'
import { Sidebar } from './Sidebar'
import { navFor } from './navItems'

/** Accounts outside a class, and classes without a semester, have nothing to read yet. */
const NothingYet = ({ hasClass }: { hasClass: boolean }) => {
  const signOut = useSignOut()
  return (
    <MessageScreen
      title={hasClass ? 'No semester yet' : 'You’re not in a class'}
      action={
        <Button
          variant="outline"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          Sign out
        </Button>
      }
    >
      {hasClass
        ? 'Your class rep hasn’t set the current semester. Your courses show up here as soon as they do.'
        : 'Ask your class rep for your class’s sign-up link, then sign in through it.'}
    </MessageScreen>
  )
}

/** Desktop (lg and up): sidebar + scrolling main. Mobile: the screen + a fixed bottom tab bar. */
export const AppShell = () => {
  const isDesktop = useIsDesktop()
  const me = useMe()
  const show = useToastStore((s) => s.show)
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { mode, items, active } = navFor(pathname)

  useEffect(() => {
    if (me.dailyXp > 0)
      show({
        badge: `+${me.dailyXp}`,
        title: 'Welcome back',
        sub: `+${me.dailyXp} XP for opening Buddy today`,
      })
  }, [me.dailyXp, show])

  const page =
    mode === 'student' && !me.class?.term ? (
      <NothingYet hasClass={me.class !== null} />
    ) : (
      <Outlet />
    )
  return (
    <div className="min-h-dvh bg-paper lg:flex">
      {isDesktop ? <Sidebar items={items} active={active} mode={mode} /> : null}
      <main className="min-w-0 flex-1">{page}</main>
      {isDesktop ? null : <BottomNav items={items} active={active} />}
      <PdfViewerHost />
    </div>
  )
}
