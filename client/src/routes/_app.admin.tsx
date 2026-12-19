import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

// Hides the screens; the API rejects non-admins itself on every /admin route.
export const Route = createFileRoute('/_app/admin')({
  beforeLoad: ({ context }) => {
    if (!context.me.isAdmin) throw redirect({ to: '/' })
  },
  component: Outlet,
})
