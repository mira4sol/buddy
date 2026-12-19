import { Outlet, useRouterState } from '@tanstack/react-router'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { PdfViewerHost } from './PdfViewerHost'
import { ToastHost } from './ToastHost'
import { sectionFor } from './navItems'

/**
 * Desktop (lg and up): sidebar + scrolling main. The library is a full-screen
 * focus mode with no sidebar. Mobile: the screen + a fixed bottom tab bar.
 */
export const AppShell = () => {
  const isDesktop = useIsDesktop()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const active = sectionFor(pathname)
  // The reading room is a full-screen focus mode with no sidebar.
  const focusMode = pathname.startsWith('/library')

  if (isDesktop) {
    return (
      <div className="flex min-h-dvh bg-paper">
        {!focusMode && <Sidebar active={active} />}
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
      <BottomNav active={active} />
      <ToastHost />
      <PdfViewerHost />
    </div>
  )
}
