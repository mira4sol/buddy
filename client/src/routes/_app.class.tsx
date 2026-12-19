import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { useConsoleStore } from '#/store/useConsoleStore'

// Hides the screens; the API checks the caller's role on every /classes route.
export const Route = createFileRoute('/_app/class')({
  beforeLoad: ({ context: { me } }) => {
    if (!me.isAdmin && (!me.class || me.class.role === 'student')) throw redirect({ to: '/' })
    // An admin outside any class first picks one.
    if (!me.class && !useConsoleStore.getState().classId) throw redirect({ to: '/admin/schools' })
  },
  component: Outlet,
})
