import { Link } from '@tanstack/react-router'
import { CalendarCheck, ChevronRight, Flame, Library, LogOut, Pencil, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { plural } from '#/lib/labels'
import { useMe, useMyStats } from '#/hooks/me/useMe'
import { useSignOut } from '#/hooks/me/useSignOut'
import { useTerm } from '#/hooks/study/useTerm'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Coin } from '#/components/ui/Coin'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { Stars } from '#/components/ui/Stars'
import { EditProfileSheet } from './EditProfileSheet'

export const badgeImage = (id: string) => `/img/badge_${id}.jpg`

export const ProfileHeader = () => {
  const me = useMe()
  const [editing, setEditing] = useState(false)
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative">
        <Avatar name={me.name} src={me.avatar} size={104} ring="var(--color-ink)" />
        <button
          type="button"
          aria-label="Edit your account"
          onClick={() => setEditing(true)}
          className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full bg-white shadow"
        >
          <Pencil size={15} />
        </button>
      </div>
      <h1 className="text-center text-[28px] font-bold tracking-[-0.6px]">{me.name}</h1>
      <div className="text-center text-[13px] text-ink-2">
        {me.class?.programme} · {me.class?.group?.name ?? 'No study group'}
      </div>
      <EditProfileSheet open={editing} onClose={() => setEditing(false)} />
    </div>
  )
}

/** "40 XP to Level 4" with the bar. */
export const LevelProgress = ({ className }: { className?: string }) => {
  const { xp, level, levelXp, nextLevelXp } = useMyStats()
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <div className="flex items-baseline justify-between">
        <span className="text-[17px] font-semibold">Level {level}</span>
        <span className="text-[13px] text-ink-2">
          {formatNumber(nextLevelXp - xp)} XP to Level {level + 1}
        </span>
      </div>
      <ProgressBar pct={(xp - levelXp) / (nextLevelXp - levelXp)} height={8} label="Level progress" />
    </div>
  )
}

export const LevelCard = () => (
  <Card className="p-4">
    <LevelProgress />
  </Card>
)

const linkCardClass = 'flex items-center gap-3 rounded-[20px] bg-surface p-3.5 text-left shadow-card'

export const StarsLinkCard = () => {
  const { stars } = useMyStats()
  return (
    <Link to="/ranks/stars" className={linkCardClass}>
      <Stars n={stars.level} />
      <span className="flex-1">
        <span className="block text-[15px] font-semibold">
          {stars.title} · {stars.type}
        </span>
        <span className="block text-[12px] text-ink-2">Reader stars</span>
      </span>
      <ChevronRight size={18} className="text-ink-3" />
    </Link>
  )
}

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
  const me = useMe()
  return (
    <>
      {me.canManageMyClass ? (
        <ConsoleCard to="/class" icon={Library} title="Class console" sub="Courses, weekly topics and study groups" />
      ) : null}
      {me.isAdmin ? (
        <ConsoleCard to="/admin" icon={ShieldCheck} title="Admin console" sub="Users, invite links and analytics" />
      ) : null}
    </>
  )
}

export const ProgressLinkCard = () => {
  const term = useTerm()
  return (
    <Link to="/me/progress" className={linkCardClass}>
      <ProgressRing pct={term.termPct} size={30} stroke={4} />
      <span className="flex-1">
        <span className="block text-[15px] font-semibold">Semester progress</span>
        <span className="block text-[12px] text-ink-2">
          {term.weeksDone} of {term.weeksTotal} course weeks · read up to week {term.readWeek}
        </span>
      </span>
      <ChevronRight size={18} className="text-ink-3" />
    </Link>
  )
}

/** The three numbers under a profile. */
export const useProfileTiles = () => {
  const { streak, coins, weeksDone } = useMyStats()
  return [
    { id: 'streak', icon: <Flame size={20} fill="var(--color-hl)" />, value: plural(streak.current, 'day'), label: `Streak · best ${streak.best}` },
    { id: 'coins', icon: <Coin className="size-5" />, value: formatNumber(coins), label: 'Coins · 1 per 10 XP' },
    { id: 'weeks', icon: <CalendarCheck size={20} />, value: formatNumber(weeksDone), label: 'Weeks finished' },
  ]
}

export const StatTiles = () => (
  <div className="grid grid-cols-3 gap-2.5">
    {useProfileTiles().map((tile) => (
      <Card key={tile.id} className="flex flex-col gap-1 rounded-[20px] p-3.5">
        {tile.icon}
        <span className="text-[20px] font-semibold">{tile.value}</span>
        <span className="text-[12px] text-ink-2">{tile.label}</span>
      </Card>
    ))}
  </div>
)

export const SignOutCard = () => {
  const signOut = useSignOut()
  return (
    <Button
      variant="behind"
      size="lg"
      disabled={signOut.isPending}
      onClick={() => signOut.mutate()}
      className="w-full"
    >
      <LogOut size={16} /> {signOut.isPending ? 'Signing out…' : 'Sign out'}
    </Button>
  )
}

export const BadgesCard = () => {
  const { badges } = useMyStats()
  return (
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
            <span className={cn('text-[13px] font-semibold', !badge.earned && 'text-ink-3')}>
              {badge.name}
              {badge.earned ? null : <span className="sr-only"> (locked)</span>}
            </span>
            <span className="text-[11px] text-ink-3">{badge.sub}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
