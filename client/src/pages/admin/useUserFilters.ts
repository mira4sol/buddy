import { useState } from 'react'
import { daysBetween } from '#/lib/date'
import { adminUsers } from '#/lib/sample-admin'
import type { AdminUser, UserRole } from '#/types/study'

export type RoleFilter = 'all' | UserRole
export type ActivityFilter = 'all' | 'active' | 'inactive'
export type UserSort = 'recent' | 'name' | 'joined' | 'xp'

/** A user is inactive after 7 days without opening Quad. */
export const isInactive = (u: AdminUser, today: string) => daysBetween(u.lastActiveDay, today) >= 7

const sorters: Record<UserSort, (a: AdminUser, b: AdminUser) => number> = {
  recent: (a, b) => b.lastActiveDay.localeCompare(a.lastActiveDay) || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
  joined: (a, b) => b.joinedDay.localeCompare(a.joinedDay),
  xp: (a, b) => b.xp - a.xp,
}

/** Search, filters and sort for the Users page. */
export const useUserFilters = (today: string) => {
  const [query, setQuery] = useState('')
  const [role, setRole] = useState<RoleFilter>('all')
  const [school, setSchool] = useState('all')
  const [activity, setActivity] = useState<ActivityFilter>('all')
  const [sort, setSort] = useState<UserSort>('recent')

  const q = query.trim().toLowerCase()
  const visible = adminUsers
    .filter((u) => !q || `${u.name} ${u.email} ${u.department}`.toLowerCase().includes(q))
    .filter((u) => role === 'all' || u.role === role)
    .filter((u) => school === 'all' || u.schoolId === school)
    .filter((u) => activity === 'all' || (activity === 'inactive') === isInactive(u, today))
    .sort(sorters[sort])

  const roleCount = (r: RoleFilter) => (r === 'all' ? adminUsers.length : adminUsers.filter((u) => u.role === r).length)

  return {
    query, setQuery, role, setRole, school, setSchool, activity, setActivity, sort, setSort,
    visible, total: adminUsers.length, roleCount,
    reset: () => {
      setQuery('')
      setRole('all')
      setSchool('all')
      setActivity('all')
    },
  }
}
