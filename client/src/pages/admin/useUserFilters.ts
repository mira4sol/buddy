import { useState } from 'react'
import { daysBetween } from '#/lib/date'
import type { AdminUser, ClassRole } from '#/types/api'

/** App admins are listed as admins, whatever they are in their class. */
export type UserRole = ClassRole | 'admin'
export const roleOf = (u: AdminUser): UserRole => (u.isAdmin ? 'admin' : (u.role ?? 'student'))

export type RoleFilter = 'all' | UserRole
export type ActivityFilter = 'all' | 'active' | 'inactive'
export type UserSort = 'recent' | 'name' | 'joined' | 'xp'

/** A user is inactive after 7 days without opening Buddy. */
export const isInactive = (u: AdminUser, today: string) => !u.lastActiveDay || daysBetween(u.lastActiveDay, today) >= 7

const sorters: Record<UserSort, (a: AdminUser, b: AdminUser) => number> = {
  recent: (a, b) => (b.lastActiveDay ?? '').localeCompare(a.lastActiveDay ?? '') || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
  joined: (a, b) => b.joinedAt.localeCompare(a.joinedAt) || b.joinedDay.localeCompare(a.joinedDay),
  xp: (a, b) => b.xp - a.xp,
}

/** Search, filters and sort for the Users page. */
export const useUserFilters = (users: Array<AdminUser>, today: string) => {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<RoleFilter>('all')
  const [school, setSchool] = useState('all')
  const [activity, setActivity] = useState<ActivityFilter>('all')
  const [sort, setSort] = useState<UserSort>('recent')

  const q = query.trim().toLowerCase()
  const visible = users
    .filter((u) => !q || `${u.name} ${u.email} ${u.department ?? ''} ${u.groupName ?? ''}`.toLowerCase().includes(q))
    .filter((u) => role === 'all' || roleOf(u) === role)
    .filter((u) => school === 'all' || u.schoolId === school)
    .filter((u) => activity === 'all' || (activity === 'inactive') === isInactive(u, today))
    .sort(sorters[sort])

  const roleCount = (r: RoleFilter) => (r === 'all' ? users.length : users.filter((u) => roleOf(u) === r).length)

  return {
    query, setQuery, role, setRole, school, setSchool, activity, setActivity, sort, setSort,
    visible, total: users.length, roleCount,
    reset: () => {
      setQuery('')
      setRole('all')
      setSchool('all')
      setActivity('all')
    },
  }
}
