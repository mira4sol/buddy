import { Link } from '@tanstack/react-router'
import { ArrowLeft, Library, ShieldCheck, UsersRound } from 'lucide-react'
import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { useMe, useMyStats } from '#/hooks/me/useMe'
import { Avatar } from '#/components/ui/Avatar'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { Tag } from '#/components/ui/Tag'
import { BrandMark } from './BrandMark'
import type { NavItem, NavMode } from './navItems'

type SidebarProps = {
  items: Array<NavItem>
  active: string | null
  /** Consoles swap the team card for what the console is for and a way back. */
  mode: NavMode
}

const ConsoleLink = ({
  to,
  icon: Icon,
  label,
}: {
  to: '/class' | '/admin'
  icon: typeof Library
  label: string
}) => (
  <Link
    to={to}
    className="flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-ink-2 hover:bg-paper"
  >
    <Icon size={17} strokeWidth={1.8} />
    {label}
  </Link>
)

const consoles = {
  admin: {
    icon: ShieldCheck,
    title: 'Admin console',
    text: 'Invite students, see who is reading and how each school is doing.',
  },
  class: {
    icon: Library,
    title: 'Class console',
    text: 'Courses, weekly topics, study groups, XP and the semester.',
  },
}

const ConsoleCard = ({
  mode,
  hasHome,
}: {
  mode: 'admin' | 'class'
  hasHome: boolean
}) => {
  const { icon: Icon, title, text } = consoles[mode]
  return (
    <div className="rounded-2xl bg-ink p-3.5 text-white">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.06em] text-hl">
        <Icon size={13} /> {title}
      </div>
      <p className="mt-1.5 text-[12px] leading-4 text-white/70">{text}</p>
      {hasHome || mode === 'class' ? (
        <Link
          to={hasHome ? '/' : '/admin'}
          className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-full bg-hl text-[13px] font-semibold text-ink"
        >
          <ArrowLeft size={14} /> {hasHome ? 'Back to Buddy' : 'Back to admin'}
        </Link>
      ) : null}
    </div>
  )
}

const TeamCard = () => {
  const { team } = useMyStats()
  return (
    <div className="rounded-2xl bg-paper p-3.5">
      <Eyebrow className="text-[10px]">Your team</Eyebrow>
      <div className="mt-1 text-[15px] font-semibold">
        {team?.name ?? 'No study group yet'}
      </div>
      {team ? (
        <div className="mt-2 flex items-center gap-2">
          {team.members.length > 1 ? (
            <AvatarStack people={team.members} max={4} size={22} />
          ) : (
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface text-ink-2">
              <UsersRound size={13} />
            </span>
          )}
          <span className="text-[11px] leading-[14px] text-ink-2">
            {team.readToday} of {team.members.length}
            <br />
            read today
          </span>
        </div>
      ) : (
        <p className="mt-1 text-[11px] text-ink-2">
          An admin can add you to one.
        </p>
      )}
    </div>
  )
}

const LevelLine = () => {
  const { level, xp } = useMyStats()
  return (
    <>
      Level {level} · {formatNumber(xp)} XP
    </>
  )
}

export const Sidebar = ({ items, active, mode }: SidebarProps) => {
  const me = useMe()
  return (
    <aside className="sticky top-0 flex h-dvh w-[248px] shrink-0 flex-col overflow-y-auto border-r border-line bg-surface px-5 pb-7 pt-6">
      <BrandMark />
      <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
        {items.map(({ section, label, to, icon: Icon }) => {
          const isActive = section === active
          return (
            <Link
              key={section}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 text-[14px]',
                isActive
                  ? 'bg-ink font-semibold text-white'
                  : 'font-medium text-ink-2 hover:bg-paper',
              )}
            >
              <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="flex-1">{label}</span>
              {section === 'feed' && me.feedNew > 0 ? (
                <Tag>{me.feedNew} new</Tag>
              ) : null}
            </Link>
          )
        })}
      </nav>

      {mode === 'student' && (me.isAdmin || me.canManageMyClass) ? (
        <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4">
          {me.canManageMyClass ? (
            <ConsoleLink to="/class" icon={Library} label="Class console" />
          ) : null}
          {me.isAdmin ? (
            <ConsoleLink to="/admin" icon={ShieldCheck} label="Admin console" />
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto flex flex-col gap-5 pt-6">
        {mode !== 'student' ? (
          <ConsoleCard mode={mode} hasHome={me.class !== null} />
        ) : me.class ? (
          <TeamCard />
        ) : null}
        <Link to="/me" className="flex items-center gap-2.5 px-1">
          <Avatar name={me.name} src={me.avatar} size={32} />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold">
              {me.name}
            </span>
            <span className="block text-[11px] text-ink-2">
              {me.class ? <LevelLine /> : 'App admin'}
            </span>
          </span>
        </Link>
      </div>
    </aside>
  )
}
