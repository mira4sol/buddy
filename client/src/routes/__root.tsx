import { Link, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { AppShell } from '#/components/layout/AppShell'
import { buttonClass } from '#/components/ui/Button'

import '../styles.css'

const RootComponent = () => (
  <>
    <AppShell />
    <TanStackDevtools
      config={{ position: 'bottom-right', hideUntilHover: true }}
      plugins={[{ name: 'TanStack Router', render: <TanStackRouterDevtoolsPanel /> }]}
    />
  </>
)

const NotFound = () => (
  <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 p-8 text-center">
    <h1 className="text-[28px] font-bold tracking-[-0.6px]">Nothing here</h1>
    <p className="text-[15px] text-ink-2">This page doesn’t exist yet.</p>
    <Link to="/" className={buttonClass()}>
      Back home
    </Link>
  </div>
)

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFound,
})
