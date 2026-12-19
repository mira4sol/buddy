import { addDays, daysBetween, formatShortDay } from '#/lib/date'
import { inviteStatus, inviteUses } from '#/lib/invites'
import { adminUsers, dailyActive, lecturesTickedThisWeek } from '#/lib/sample-admin'
import { useAcademicStore } from '#/store/useAcademicStore'
import { useToday } from '#/hooks/useToday'
import { useInviteStore } from '#/store/useInviteStore'
import type { ColumnDatum } from '#/components/ui/ColumnChart'

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' })

/** Everything the admin overview shows, derived from users and invite links. */
export const useAdminStats = () => {
  const today = useToday()
  const invites = useInviteStore((s) => s.invites)
  const schools = useAcademicStore((s) => s.schools)
  const users = adminUsers
  const activeWithin = (days: number) => users.filter((u) => daysBetween(u.lastActiveDay, today) < days)

  const activeToday = activeWithin(1).length
  const weeklyActive = activeWithin(7).length
  const newThisWeek = users.filter((u) => daysBetween(u.joinedDay, today) < 7).length

  const dailyActiveChart: Array<ColumnDatum> = dailyActive.map(({ day, count }) => ({
    label: WEEKDAY.format(new Date(`${day}T12:00:00Z`)).slice(0, 2),
    value: day === today ? activeToday : count,
    detail: day === today ? 'Today' : formatShortDay(day),
  }))

  const signupsChart: Array<ColumnDatum> = Array.from({ length: 8 }, (_, i) => {
    const end = addDays(today, -7 * (7 - i))
    const start = addDays(end, -6)
    const value = users.filter((u) => u.joinedDay >= start && u.joinedDay <= end).length
    return { label: i === 7 ? 'Now' : `-${7 - i}w`, value, detail: `${formatShortDay(start)} – ${formatShortDay(end)}` }
  })

  const bySchool = schools
    .map((school) => {
      const members = users.filter((u) => u.schoolId === school.id)
      const active = members.filter((u) => daysBetween(u.lastActiveDay, today) < 7)
      const weekPct = active.length ? active.reduce((sum, u) => sum + u.weekPct, 0) / active.length : 0
      return { school, students: members.length, active: active.length, weekPct }
    })
    .sort((a, b) => b.students - a.students)

  const recentSignups = [...users].sort((a, b) => b.joinedDay.localeCompare(a.joinedDay)).slice(0, 6)

  const liveInvites = invites
    .filter((i) => inviteStatus(i, today) === 'active')
    .map((invite) => ({ invite, uses: inviteUses(invite, users) }))
    .sort((a, b) => b.uses - a.uses)

  const activeUsers = activeWithin(7)
  const avgWeekPct = activeUsers.length ? activeUsers.reduce((s, u) => s + u.weekPct, 0) / activeUsers.length : 0

  return {
    today,
    total: users.length,
    activeToday,
    weeklyActive,
    newThisWeek,
    lecturesTickedThisWeek,
    avgWeekPct,
    dailyActiveChart,
    signupsChart,
    bySchool,
    recentSignups,
    liveInvites,
  }
}
