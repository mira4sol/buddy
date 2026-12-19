import { Link } from '@tanstack/react-router'
import { cn } from '#/lib/cn'
import { avatars, campus, me, person, team } from '#/lib/sample-data'
import { formatNumber } from '#/lib/date'
import { useStudyStore } from '#/store/useStudyStore'
import { Avatar } from '#/components/ui/Avatar'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { Tag } from '#/components/ui/Tag'
import { Pill } from '#/components/ui/Pill'
import { BrandMark } from './BrandMark'
import { navItems } from './navItems'
import type { NavSection } from './navItems'

type SidebarProps = { active: NavSection }

export const Sidebar = ({ active }: SidebarProps) => {
  const xp = useStudyStore((s) => s.xp)
  return (
    <aside className="sticky top-0 flex h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-surface px-5 pb-7 pt-6">
      <BrandMark />
      <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
        {navItems.map(({ section, label, to, icon: Icon }) => {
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
              {section === 'library' && (
                <Pill dot className="gap-1 px-2 py-0.5 text-[11px]">
                  {campus.libraryReading} live
                </Pill>
              )}
              {section === 'feed' && <Tag>{campus.feedNew} new</Tag>}
            </Link>
          )
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-5">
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
