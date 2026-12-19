import { Button } from '#/components/ui/Button'
import { useMe } from '#/hooks/me/useMe'
import { useSignOut } from '#/hooks/me/useSignOut'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { useToday } from '#/hooks/useToday'
import { Outlet, useRouterState } from '@tanstack/react-router'
import { useState } from 'react'
import { BottomNav } from './BottomNav'
import { DailyCheckInModal } from './DailyCheckInModal'
import { MessageScreen } from './MessageScreen'
import { PdfViewerHost } from './PdfViewerHost'
import { Sidebar } from './Sidebar'
import { navFor } from './navItems'

const checkInKey = (userId: string, today: string) => `buddy:checkin:${userId}:${today}`

const wasDismissed = (userId: string, today: string) => {
  try {
    return sessionStorage.getItem(checkInKey(userId, today)) === '1'
  } catch {
    return false
  }
}

const markDismissed = (userId: string, today: string) => {
  try {
    sessionStorage.setItem(checkInKey(userId, today), '1')
  } catch {
    // Ignore storage errors in private browsing.
  }
}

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
  const today = useToday()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { mode, items, active } = navFor(pathname)
  const [celebration, setCelebration] = useState<{ day: string; xp: number; dismissed: boolean } | null>(() =>
    me.dailyXp > 0 && !wasDismissed(me.id, today) ? { day: today, xp: me.dailyXp, dismissed: false } : null,
  )

  // Handles long-lived tabs crossing midnight into a new Lagos day.
  if (me.dailyXp > 0 && celebration?.day !== today && !wasDismissed(me.id, today)) {
    setCelebration({ day: today, xp: me.dailyXp, dismissed: false })
  }

  const handleDismissCelebration = () => {
    markDismissed(me.id, today)
    setCelebration((prev) => (prev ? { ...prev, dismissed: true } : null))
  }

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
      {celebration && !celebration.dismissed ? (
        <DailyCheckInModal
          xp={celebration.xp}
          hasClass={me.class !== null}
          onClose={handleDismissCelebration}
        />
      ) : null}
    </div>
  )
}
