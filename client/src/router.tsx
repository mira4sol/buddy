import { createRouter as createTanStackRouter } from '@tanstack/react-router'
import { NotFound } from '#/components/layout/NotFound'
import { PageSkeleton } from '#/components/layout/PageSkeleton'
import { RouteError } from '#/components/layout/RouteError'
import { queryClient } from '#/lib/queryClient'
import { routeTree } from './routeTree.gen'

export const getRouter = () =>
  createTanStackRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: 'intent',
    // TanStack Query decides what is fresh, not the router.
    defaultPreloadStaleTime: 0,
    defaultPendingMs: 150,
    defaultPendingComponent: PageSkeleton,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: NotFound,
  })

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
