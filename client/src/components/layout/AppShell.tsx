import { Outlet, useRouterState } from '@tanstack/react-router'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { PdfViewerHost } from './PdfViewerHost'
import { ToastHost } from './ToastHost'
import { navFor } from './navItems'

/**
 * Desktop (lg and up): sidebar + scrolling main. The library is a full-screen
 * focus mode with no sidebar. Mobile: the screen + a fixed bottom tab bar.
 */
export const AppShell = () => {
  const isDesktop = useIsDesktop()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { mode, items, active } = navFor(pathname)
  // The reading room is a full-screen focus mode; the invite sign-up page is
  // public. Neither shows navigation.
  const focusMode = pathname.startsWith('/library')
  const bare = pathname.startsWith('/join')

  if (bare) {
    return (
      <div className="min-h-dvh bg-paper">
        <main>
          <Outlet />
        </main>
        <ToastHost />
      </div>
    )
  }

  if (isDesktop) {
    return (
      <div className="flex min-h-dvh bg-paper">
        {!focusMode && <Sidebar items={items} active={active} mode={mode} />}
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
        <ToastHost />
        <PdfViewerHost />
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-paper">
      <main>
        <Outlet />
      </main>
      <BottomNav items={items} active={active} />
      <ToastHost />
      <PdfViewerHost />
    </div>
  )
}
