import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { me } from '#/lib/sample-data'

// Client-side guard for the sample session. The API must also reject
// non-admins on every /api/v1/admin route; this only hides the screens.
export const Route = createFileRoute('/admin')({
  beforeLoad: () => {
    if (me.role !== 'admin') throw redirect({ to: '/' })
  },
  component: Outlet,
})
