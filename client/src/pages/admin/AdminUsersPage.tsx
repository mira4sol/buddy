import { Download, Flame, Search, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatDaysAgo, formatNumber, formatShortDay, percent } from '#/lib/date'
import { initials } from '#/lib/initials'
import { roleLabel } from '#/lib/sample-admin'
import { useToday } from '#/hooks/useToday'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { useAcademicStore, useSchoolName } from '#/store/useAcademicStore'
import { useClassStore } from '#/store/useClassStore'
import { useToastStore } from '#/store/useToastStore'
import { Avatar } from '#/components/ui/Avatar'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Tag } from '#/components/ui/Tag'
import type { AdminUser, UserRole } from '#/types/study'
import { AdminScreen } from './AdminScreen'
import { MemberGroupSheet } from './MemberGroupSheet'
import { isInactive, useUserFilters } from './useUserFilters'
import type { ActivityFilter, RoleFilter, UserSort } from './useUserFilters'

const RoleTag = ({ role }: { role: UserRole }) =>
  role === 'student' ? (
    <Tag>{roleLabel[role]}</Tag>
  ) : (
    <Tag tone="ink" className={role === 'admin' ? 'text-hl' : undefined}>
      {roleLabel[role]}
    </Tag>
  )

const LastActive = ({ user, today }: { user: AdminUser; today: string }) => {
  const inactive = isInactive(user, today)
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[12px]', inactive ? 'text-ink-3' : 'text-ink-2')}>
      <span
        className={cn(
          'size-2 rounded-full',
          user.lastActiveDay === today ? 'bg-ink' : inactive ? 'border border-ink-3' : 'bg-ink-3',
        )}
      />
      {inactive ? `Inactive · ${formatDaysAgo(user.lastActiveDay, today)}` : formatDaysAgo(user.lastActiveDay, today)}
    </span>
  )
}

const GroupButton = ({ user, group, onClick }: { user: AdminUser; group: string | null; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={`Change study group for ${user.name}`}
    className={cn(
      'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-semibold transition hover:border-ink',
      group ? 'border-line bg-surface text-ink' : 'border-dashed border-ink-3 text-ink-2',
    )}
  >
    <UsersRound size={13} />
    {group ? group.replace('Study group', 'Group') : 'No group'}
  </button>
)

const selectClass =
  'h-10 rounded-xl border border-line bg-surface px-3 text-[13px] font-medium text-ink outline-none focus-visible:border-ink'

export const AdminUsersPage = () => {
  const today = useToday()
  const isDesktop = useIsDesktop()
  const show = useToastStore((s) => s.show)
  const f = useUserFilters(today)
  const schools = useAcademicStore((s) => s.schools)
  const schoolName = useSchoolName()
  const groups = useClassStore((s) => s.groups)
  const membership = useClassStore((s) => s.membership)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const groupOf = (u: AdminUser) => groups.find((g) => g.id === membership[u.id])?.name ?? null

  const roleOptions = (['all', 'student', 'course_rep', 'admin'] as Array<RoleFilter>).map((value) => ({
    value,
    label: `${value === 'all' ? 'All' : `${roleLabel[value]}s`} ${f.roleCount(value)}`,
  }))

  return (
    <AdminScreen
      title="Users"
      actions={
        <button
          type="button"
          onClick={() => show({ title: 'CSV export arrives with the API', sub: `${f.visible.length} users match these filters` })}
          className={buttonClass({ variant: 'outline' })}
        >
          <Download size={16} /> Export CSV
        </button>
      }
    >
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="flex h-10 flex-1 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-ink-2 focus-within:border-ink">
            <Search size={16} aria-hidden />
            <span className="sr-only">Search users</span>
            <input
              type="search"
              value={f.query}
              onChange={(e) => f.setQuery(e.target.value)}
              placeholder="Search name, email or department"
              className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 lg:flex">
            <select aria-label="School" value={f.school} onChange={(e) => f.setSchool(e.target.value)} className={cn(selectClass, 'col-span-2')}>
              <option value="all">All schools</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Activity"
              value={f.activity}
              onChange={(e) => f.setActivity(e.target.value as ActivityFilter)}
              className={selectClass}
            >
              <option value="all">Any activity</option>
              <option value="active">Active this week</option>
              <option value="inactive">Inactive 7d+</option>
            </select>
            <select aria-label="Sort by" value={f.sort} onChange={(e) => f.setSort(e.target.value as UserSort)} className={selectClass}>
              <option value="recent">Last active</option>
              <option value="joined">Newest</option>
              <option value="name">Name</option>
              <option value="xp">Most XP</option>
            </select>
          </div>
        </div>
        <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
          <SegmentedControl
            label="Role"
            options={roleOptions}
            value={f.role}
            onChange={f.setRole}
            className="min-w-[440px] lg:w-[520px]"
            itemClassName="whitespace-nowrap"
          />
        </div>
      </Card>

      <div className="flex items-center justify-between text-[13px] text-ink-2">
        <span>
          Showing <b className="text-ink">{f.visible.length}</b> of {f.total} users
        </span>
        {f.visible.length !== f.total ? (
          <button type="button" onClick={f.reset} className="font-semibold text-ink">
            Clear filters
          </button>
        ) : null}
      </div>

      {f.visible.length === 0 ? (
        <Card className="p-10 text-center text-[14px] text-ink-2">No users match these filters.</Card>
      ) : isDesktop ? (
        <Card className="overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[.06em] text-ink-3">
                <th className="py-3 pl-5 font-semibold">User</th>
                <th className="py-3 font-semibold">School · department</th>
                <th className="py-3 font-semibold">Role</th>
                <th className="py-3 font-semibold">Group</th>
                <th className="w-[170px] py-3 font-semibold">This week</th>
                <th className="py-3 font-semibold">Streak</th>
                <th className="py-3 font-semibold">Last active</th>
                <th className="py-3 pr-5 font-semibold">Joined</th>
              </tr>
            </thead>
            <tbody>
              {f.visible.map((u) => (
                <tr key={u.id} className={cn('border-b border-line last:border-0 hover:bg-paper', isInactive(u, today) && 'opacity-70')}>
                  <td className="py-3 pl-5">
                    <span className="flex items-center gap-3">
                      <Avatar src={u.avatar} initials={initials(u.name)} size={36} />
                      <span className="min-w-0">
                        <span className="block text-[14px] font-semibold">{u.name}</span>
                        <span className="block text-[12px] text-ink-2">{u.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-3 text-[13px]">
                    <span className="block">{u.department}</span>
                    <span className="block text-[12px] text-ink-3">{schoolName(u.schoolId)}</span>
                  </td>
                  <td className="py-3">
                    <RoleTag role={u.role} />
                  </td>
                  <td className="py-3 pr-4">
                    <GroupButton user={u} group={groupOf(u)} onClick={() => setEditing(u)} />
                  </td>
                  <td className="py-3 pr-6">
                    <span className="flex items-center gap-2">
                      <ProgressBar pct={u.weekPct} label={`${u.name} this week`} />
                      <span className="w-9 shrink-0 text-right text-[12px] font-semibold">{percent(u.weekPct)}</span>
                    </span>
                  </td>
                  <td className="py-3 text-[13px] font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Flame size={14} fill={u.streak > 0 ? 'var(--color-hl)' : 'none'} className={u.streak > 0 ? 'text-ink' : 'text-ink-3'} />
                      {u.streak}
                    </span>
                  </td>
                  <td className="py-3">
                    <LastActive user={u} today={today} />
                  </td>
                  <td className="py-3 pr-5 text-[12px] text-ink-2">{formatShortDay(u.joinedDay)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <Card className="px-4 py-1">
          <ul className="divide-y divide-line">
            {f.visible.map((u) => (
              <li key={u.id} className={cn('flex items-center gap-3 py-3', isInactive(u, today) && 'opacity-70')}>
                <Avatar src={u.avatar} initials={initials(u.name)} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] font-semibold">{u.name}</span>
                    {u.role !== 'student' ? <RoleTag role={u.role} /> : null}
                  </span>
                  <span className="block truncate text-[12px] text-ink-2">{u.department}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <GroupButton user={u} group={groupOf(u)} onClick={() => setEditing(u)} />
                    <LastActive user={u} today={today} />
                    <span className="text-[12px] text-ink-2">
                      {percent(u.weekPct)} this week · {formatNumber(u.xp)} XP
                    </span>
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <MemberGroupSheet user={editing} onClose={() => setEditing(null)} />
    </AdminScreen>
  )
}
