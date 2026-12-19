import { Link } from '@tanstack/react-router'
import { badgeImage, badges, me, person, team } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { useProfile } from './useProfile'

const earned = badges.filter((b) => b.earned).length
// Earned badges first, then the locked ones.
const ordered = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned))

/** Compact profile, level, stats and badges (desktop feed sidebar). */
export const ProfileSummaryCard = () => {
  const { xpToNext, levelPct, stats } = useProfile()
  return (
    <Card className="p-5">
      <Link to="/me" className="flex items-center gap-3.5">
        <Avatar src={person('you').avatar} size={58} ring="var(--color-ink)" />
        <span>
          <span className="block text-[20px] font-semibold leading-6">{me.name}</span>
          <span className="block text-[12px] leading-4 text-ink-2">{me.programme}</span>
          <span className="block text-[12px] leading-4 text-ink-2">Team {team.name}</span>
        </span>
      </Link>
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-[13px] font-semibold">Level {me.level}</span>
        <span className="text-[11px] text-ink-2">
          {xpToNext} XP to Level {me.level + 1}
        </span>
      </div>
      <ProgressBar pct={levelPct} className="mt-1.5" label="Level progress" />
      <div className="mt-3 grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.id} className="rounded-xl bg-paper px-3 py-2.5">
            <div className="text-[15px] font-semibold leading-5">{stat.value}</div>
            <div className="text-[11px] leading-4 text-ink-2">{stat.label}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-[15px] font-semibold">Badges</span>
        <span className="text-[11px] text-ink-2">
          {earned} of {badges.length}
        </span>
      </div>
      <ul className="mt-2.5 flex gap-2.5">
        {ordered.map((badge) => (
          <li key={badge.id}>
            <img
              src={badgeImage(badge.id)}
              alt={badge.earned ? badge.name : `${badge.name} (locked)`}
              title={badge.name}
              width={34}
              height={34}
              className={cn('size-[34px] rounded-full object-cover', !badge.earned && 'opacity-35 grayscale')}
            />
          </li>
        ))}
      </ul>
    </Card>
  )
}
