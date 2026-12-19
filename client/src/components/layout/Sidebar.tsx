import { Link } from '@tanstack/react-router'
import { ArrowLeft, Library, ShieldCheck } from 'lucide-react'
import { cn } from '#/lib/cn'
import { avatars, campus, me, person, team } from '#/lib/sample-data'
import { useMe } from '#/hooks/useMe'
import { useClassStore } from '#/store/useClassStore'
import { formatNumber } from '#/lib/date'
import { useStudyStore } from '#/store/useStudyStore'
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
  mode?: NavMode
}

const ConsoleLink = ({ to, icon: Icon, label }: { to: '/class' | '/admin'; icon: typeof Library; label: string }) => (
  <Link
    to={to}
    className="flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium text-ink-2 hover:bg-paper"
  >
    <Icon size={17} strokeWidth={1.8} />
    {label}
  </Link>
)

export const Sidebar = ({ items, active, mode = 'student' }: SidebarProps) => {
  const xp = useStudyStore((s) => s.xp)
  const access = useMe()
  const activeClass = useClassStore((s) => s.activeClass)
  return (
    <aside className="sticky top-0 flex h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-surface px-5 pb-7 pt-6">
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
                isActive ? 'bg-ink font-semibold text-white' : 'font-medium text-ink-2 hover:bg-paper',
              )}
            >
              <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
              <span className="flex-1">{label}</span>
              {section === 'feed' && <Tag>{campus.feedNew} new</Tag>}
            </Link>
          )
        })}
      </nav>

      {mode === 'student' && (access.isAdmin || access.canManageMyClass) ? (
        <div className="mt-4 flex flex-col gap-1 border-t border-line pt-4">
          {access.canManageMyClass ? <ConsoleLink to="/class" icon={Library} label="Class console" /> : null}
          {access.isAdmin ? <ConsoleLink to="/admin" icon={ShieldCheck} label="Admin console" /> : null}
        </div>
      ) : null}

      <div className="mt-auto flex flex-col gap-5">
        {mode !== 'student' ? (
          <div className="rounded-2xl bg-ink p-3.5 text-white">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.06em] text-hl">
              {mode === 'admin' ? <ShieldCheck size={13} /> : <Library size={13} />}
              {mode === 'admin' ? 'Admin console' : 'Class console'}
            </div>
            <p className="mt-1.5 text-[12px] leading-4 text-white/70">
              {mode === 'admin'
                ? 'Invite students, see who is reading and how each school is doing.'
                : `${activeClass}: courses, weekly topics and study groups.`}
            </p>
            <Link
              to="/"
              className="mt-3 flex h-9 items-center justify-center gap-1.5 rounded-full bg-hl text-[13px] font-semibold text-ink"
            >
              <ArrowLeft size={14} /> Back to Quad
            </Link>
          </div>
        ) : (
        <div className="rounded-2xl bg-paper p-3.5">
          <Eyebrow className="text-[10px]">Your team</Eyebrow>
          <div className="mt-1 text-[15px] font-semibold">{team.name}</div>
          <div className="mt-2 flex items-center gap-2">
            <AvatarStack srcs={avatars(team.readers)} size={22} overlap={6} />
            <span className="text-[11px] leading-[14px] text-ink-2">
              {team.reading} of {team.size}
              <br />
              reading
            </span>
          </div>
        </div>
        )}
        <Link to="/me" className="flex items-center gap-2.5 px-1">
          <Avatar src={person('you').avatar} size={32} />
          <span>
            <span className="block text-[14px] font-semibold">{me.name}</span>
            <span className="block text-[11px] text-ink-2">
              Level {me.level} · {formatNumber(xp)} XP
            </span>
          </span>
        </Link>
      </div>
    </aside>
  )
}
