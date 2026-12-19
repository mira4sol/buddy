import { Link } from '@tanstack/react-router'
import { cn } from '#/lib/cn'
import { useMe, useMyStats } from '#/hooks/me/useMe'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { LevelProgress, badgeImage, useProfileTiles } from './MeSections'

/** Compact profile, level, stats and badges (desktop feed sidebar). */
export const ProfileSummaryCard = () => {
  const me = useMe()
  const { badges } = useMyStats()
  const tiles = useProfileTiles()
  // Earned badges first, then the locked ones.
  const ordered = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned))
  return (
    <Card className="p-5">
      <Link to="/me" className="flex items-center gap-3.5">
        <Avatar name={me.name} src={me.avatar} size={58} ring="var(--color-ink)" />
        <span className="min-w-0">
          <span className="block truncate text-[20px] font-semibold leading-6">{me.name}</span>
          <span className="block text-[12px] leading-4 text-ink-2">{me.class?.programme}</span>
          <span className="block text-[12px] leading-4 text-ink-2">{me.class?.group?.name ?? 'No study group'}</span>
        </span>
      </Link>
      <LevelProgress className="mt-4" />
      <div className="mt-3 grid grid-cols-3 gap-2">
        {tiles.map((tile) => (
          <div key={tile.id} className="rounded-xl bg-paper px-3 py-2.5">
            <div className="text-[15px] font-semibold leading-5">{tile.value}</div>
            <div className="text-[11px] leading-4 text-ink-2">{tile.label}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-baseline justify-between">
        <span className="text-[15px] font-semibold">Badges</span>
        <span className="text-[11px] text-ink-2">
          {badges.filter((b) => b.earned).length} of {badges.length}
        </span>
      </div>
      <ul className="mt-2.5 flex gap-2.5">
        {ordered.map((badge) => (
          <li key={badge.id}>
            <img
              src={badgeImage(badge.id)}
              alt={badge.earned ? badge.name : `${badge.name} (locked)`}
              title={`${badge.name}: ${badge.sub}`}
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
