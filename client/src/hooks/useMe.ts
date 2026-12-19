import { myClass, myUserId } from '#/lib/sample-admin'
import { me } from '#/lib/sample-data'
import { canManageClass } from '#/lib/access'
import { useClassStore } from '#/store/useClassStore'

/** The signed-in person as the access rules see them (sample session). */
export const mePerson = { id: myUserId, role: me.role, department: myClass }

/** What the signed-in person may open. */
export const useMe = () => {
  const managers = useClassStore((s) => s.managers)
  return {
    ...mePerson,
    isAdmin: me.role === 'admin',
    canManageMyClass: canManageClass(mePerson, myClass, managers),
  }
}
