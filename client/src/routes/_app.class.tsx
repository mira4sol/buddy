import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { canManageClass } from '#/lib/access'
import { mePerson } from '#/hooks/useMe'
import { useClassStore } from '#/store/useClassStore'

// Client-side guard for the sample session. The API must also check, on every
// class route, that the caller is an admin or a rep or manager of that class.
export const Route = createFileRoute('/class')({
  beforeLoad: () => {
    const { managers } = useClassStore.getState()
    if (!canManageClass(mePerson, mePerson.department, managers)) throw redirect({ to: '/' })
  },
  component: Outlet,
})
