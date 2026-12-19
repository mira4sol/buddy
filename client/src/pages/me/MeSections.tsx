import { Link } from '@tanstack/react-router'
import { ChevronRight, Clock, Flame, Library, Pencil, ShieldCheck } from 'lucide-react'
import { useMe } from '#/hooks/useMe'
import { badgeImage, badges, me, person, semester, team, yourStars } from '#/lib/sample-data'
import { useSemesterProgress } from './useSemesterProgress'
import { cn } from '#/lib/cn'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { Coin } from '#/components/ui/Coin'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { Stars } from '#/components/ui/Stars'
import { useProfile } from './useProfile'
import type React from 'react'

export const ProfileHeader = () => (
  <div className="flex flex-col items-center gap-1.5">
    <div className="relative">
      <Avatar src={person('you').avatar} size={104} ring="var(--color-ink)" />
      <button
        type="button"
        aria-label="Edit profile"
        className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-white shadow"
      >
        <Pencil size={15} />
      </button>
    </div>
    <h1 className="text-[28px] font-bold tracking-[-0.6px]">{me.name}</h1>
    <div className="text-[13px] text-ink-2">
      {me.programme} · Team {team.name}
    </div>
  </div>
)

export const LevelCard = () => {
  const { xpToNext, levelPct } = useProfile()
  return (
    <Card className="flex flex-col gap-2.5 p-4">
      <div className="flex justify-between">
        <span className="text-[17px] font-semibold">Level {me.level}</span>
        <span className="text-[13px] text-ink-2">
          {xpToNext} XP to Level {me.level + 1}
        </span>
      </div>
      <ProgressBar pct={levelPct} height={8} label="Level progress" />
    </Card>
  )
}

const linkCardClass = 'flex items-center gap-3 rounded-[20px] bg-surface p-3.5 text-left shadow-card'

export const StarsLinkCard = () => (
  <Link to="/ranks/stars" className={linkCardClass}>
    <Stars n={yourStars.level} />
    <span className="flex-1">
      <span className="block text-[15px] font-semibold">
        {yourStars.title} · {yourStars.type}
      </span>
      <span className="block text-[12px] text-ink-2">Reader stars</span>
    </span>
    <ChevronRight size={18} className="text-ink-3" />
  </Link>
)

const ConsoleCard = ({ to, icon: Icon, title, sub }: { to: '/admin' | '/class'; icon: typeof ShieldCheck; title: string; sub: string }) => (
  <Link to={to} className={cn(linkCardClass, 'bg-ink text-white')}>
    <span className="flex size-10 items-center justify-center rounded-xl bg-hl text-ink">
      <Icon size={19} />
    </span>
    <span className="flex-1">
      <span className="block text-[15px] font-semibold">{title}</span>
      <span className="block text-[12px] text-white/60">{sub}</span>
    </span>
    <ChevronRight size={18} className="text-white/50" />
  </Link>
)

/** The mobile way into the consoles, for the people allowed in. */
export const ConsoleLinkCards = () => {
  const access = useMe()
  return (
    <>
      {access.canManageMyClass ? (
        <ConsoleCard to="/class" icon={Library} title="Class console" sub="Courses, weekly topics and study groups" />
      ) : null}
      {access.isAdmin ? (
        <ConsoleCard to="/admin" icon={ShieldCheck} title="Admin console" sub="Users, invite links and analytics" />
      ) : null}
    </>
  )
}

export const ProgressLinkCard = () => {
  const { done, pct } = useSemesterProgress()
  return (
    <Link to="/me/progress" className={linkCardClass}>
      <ProgressRing pct={pct} size={30} stroke={4} />
      <span className="flex-1">
        <span className="block text-[15px] font-semibold">LMS progress</span>
        <span className="block text-[12px] text-ink-2">
          {done} of {semester.totalItems} items marked done
        </span>
      </span>
      <ChevronRight size={18} className="text-ink-3" />
    </Link>
  )
}

const statIcon: Record<string, React.ReactNode> = {
  streak: <Flame size={20} fill="var(--color-ink)" />,
  coins: <Coin className="size-5" />,
  library: <Clock size={20} />,
}

export const StatTiles = () => {
  const { stats } = useProfile()
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {stats.map((stat) => (
        <Card key={stat.id} className="flex flex-col gap-1 rounded-[20px] p-3.5">
          {statIcon[stat.id]}
          <span className="text-[22px] font-semibold">{stat.value}</span>
          <span className="text-[12px] text-ink-2">{stat.label}</span>
        </Card>
      ))}
    </div>
  )
}

export const BadgesCard = () => (
  <Card className="p-4">
    <div className="mb-3 flex justify-between">
      <span className="text-[17px] font-semibold">Badges</span>
      <span className="text-[13px] text-ink-2">
        {badges.filter((b) => b.earned).length} of {badges.length}
      </span>
    </div>
    <ul className="grid grid-cols-3 gap-y-4">
      {badges.map((badge) => (
        <li key={badge.id} className="flex flex-col items-center gap-1 text-center">
          <img
            src={badgeImage(badge.id)}
            alt=""
            width={64}
            height={64}
            className={cn('size-16 rounded-full object-cover', !badge.earned && 'opacity-35 grayscale')}
          />
          <span className={cn('text-[13px] font-semibold', !badge.earned && 'text-ink-3')}>{badge.name}</span>
          <span className="text-[11px] text-ink-3">{badge.earned ? badge.sub : 'Locked'}</span>
        </li>
      ))}
    </ul>
  </Card>
)
