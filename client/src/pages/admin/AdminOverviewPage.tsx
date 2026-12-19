import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Activity, ArrowRight, BookCheck, Link2, UserPlus, Users } from 'lucide-react'
import { formatDaysAgo, formatNumber, formatShortDay, percent } from '#/lib/date'
import { plural } from '#/lib/labels'
import { adminQueries } from '#/hooks/admin/queries'
import { useToday } from '#/hooks/useToday'
import { buttonClass } from '#/components/ui/Button'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { ColumnChart } from '#/components/ui/ColumnChart'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { StatCard } from '#/components/ui/StatCard'
import { Tag } from '#/components/ui/Tag'
import { AdminScreen } from './AdminScreen'
import type React from 'react'

const Panel = ({ title, sub, action, children, className }: {
  title: string
  sub?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) => (
  <Card className={className ? `p-5 ${className}` : 'p-5'}>
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[17px] font-semibold">{title}</h2>
        {sub ? <p className="text-[12px] text-ink-2">{sub}</p> : null}
      </div>
      {action}
    </div>
    {children}
  </Card>
)

export const AdminOverviewPage = () => {
  const today = useToday()
  const { data: stats } = useSuspenseQuery(adminQueries.overview())
  const ofAll = (n: number) => percent(stats.users ? n / stats.users : 0)
  return (
    <AdminScreen
      title="Overview"
      actions={
        <Link to="/admin/invites" className={buttonClass({ variant: 'ink', size: 'md' })}>
          <UserPlus size={16} /> New invite link
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={Users} value={formatNumber(stats.users)} caption={`Accounts · +${stats.newThisWeek} this week`} />
        <StatCard
          icon={Activity}
          value={`${stats.activeToday}`}
          caption={`Active today · ${ofAll(stats.activeToday)} of students`}
        />
        <StatCard
          icon={UserPlus}
          value={`${stats.activeThisWeek}`}
          caption={`Active this week · ${ofAll(stats.activeThisWeek)}`}
        />
        <StatCard
          icon={BookCheck}
          value={formatNumber(stats.lecturesThisWeek)}
          caption={`Lectures ticked this week · avg ${percent(stats.averageWeekPct)} done`}
        />
      </div>

      <div className="grid gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="Daily active students" sub="Students who opened Buddy, last 14 days">
          <ColumnChart
            data={stats.daily.map((d) => ({ label: formatShortDay(d.day), value: d.students, detail: formatShortDay(d.day) }))}
            unit="students"
            title="Daily active students, last 14 days"
            highlightLast
            labelEvery={3}
            height={200}
          />
        </Panel>
        <Panel title="Sign-ups" sub="New accounts per week, all invite links">
          <ColumnChart
            data={stats.signups.map((w) => ({
              label: formatShortDay(w.from),
              value: w.users,
              detail: `${formatShortDay(w.from)} to ${formatShortDay(w.to)}`,
            }))}
            unit="sign-ups"
            title="Sign-ups per week"
            highlightLast
            labelEvery={2}
            height={200}
          />
        </Panel>
      </div>

      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel title="Schools" sub="Students, weekly active and this week's average progress">
          <ul className="flex flex-col gap-4">
            {stats.schools.map(({ id, name, students, active, weekPct }) => (
              <li key={id}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[14px] font-semibold">{name}</span>
                  <span className="shrink-0 text-[12px] text-ink-2">
                    {plural(students, 'student')} · {active} active
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <ProgressBar pct={weekPct} height={8} label={`${name} weekly progress`} />
                  <span className="w-10 shrink-0 text-right text-[12px] font-semibold">{percent(weekPct)}</span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="flex flex-col gap-4">
          <Panel
            title="Recent sign-ups"
            action={
              <Link to="/admin/users" className="flex items-center gap-1 text-[13px] font-semibold">
                All users <ArrowRight size={14} />
              </Link>
            }
          >
            <ul className="flex flex-col gap-3">
              {stats.recent.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <Avatar name={u.name} src={u.avatar} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{u.name}</span>
                    <span className="block truncate text-[11px] text-ink-2">
                      {u.department ?? 'No class'}{u.school ? ` · ${u.school.replace('School of ', '')}` : ''}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-ink-3">{formatDaysAgo(u.joinedDay, today)}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel
            title="Live invite links"
            sub={`${plural(stats.liveInvites.length, 'link')} accepting sign-ups`}
            action={
              <Link to="/admin/invites" className="flex items-center gap-1 text-[13px] font-semibold">
                Manage <ArrowRight size={14} />
              </Link>
            }
          >
            <ul className="flex flex-col gap-2">
              {stats.liveInvites.slice(0, 3).map((invite) => (
                <li key={invite.id} className="flex items-center gap-3 rounded-xl bg-paper px-3 py-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-ink text-hl">
                    <Link2 size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">{invite.label}</span>
                    <span className="block truncate text-[11px] text-ink-2">
                      {invite.kind === 'admin'
                        ? `App admin · ${invite.email ?? ''}`
                        : `${invite.department ?? ''} · ${invite.className ?? ''}`}
                    </span>
                  </span>
                  <Tag tone="soft">
                    {invite.uses} {invite.kind === 'admin' ? 'claimed' : 'joined'}
                  </Tag>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </AdminScreen>
  )
}
