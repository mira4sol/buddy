import { Outlet, createRootRouteWithContext } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { ToastHost } from '#/components/layout/ToastHost'
import type { QueryClient } from '@tanstack/react-query'

import '../styles.css'

const RootComponent = () => (
  <>
    <Outlet />
    <ToastHost />
    <TanStackDevtools
      config={{ position: 'bottom-right', hideUntilHover: true }}
      plugins={[{ name: 'TanStack Router', render: <TanStackRouterDevtoolsPanel /> }]}
    />
  </>
)

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({ component: RootComponent })
