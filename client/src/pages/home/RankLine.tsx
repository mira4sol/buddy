import { Link } from '@tanstack/react-router'
import { ChevronRight, Zap } from 'lucide-react'
import { cn } from '#/lib/cn'
import { plural } from '#/lib/labels'
import { useMyStats } from '#/hooks/me/useMe'

const changeText = (change: number) =>
  change === 0 ? '' : ` · ${change > 0 ? 'up' : 'down'} ${plural(Math.abs(change), 'place')}`

/** One tappable line to the leaderboard: weekly XP and rank. */
export const RankLine = ({ className }: { className?: string }) => {
  const { weekXp, weekRank, rankChange, classSize } = useMyStats()
  return (
    <Link
      to="/ranks"
      className={cn('flex items-center gap-3 rounded-[22px] bg-surface p-4 shadow-card transition hover:-translate-y-0.5', className)}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-hl">
        <Zap size={18} fill="var(--color-ink)" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">+{weekXp} XP this week</span>
        <span className="block text-[12px] text-ink-2">
          {weekRank ? `#${weekRank} of ${classSize} in your class${changeText(rankChange)}` : 'Finish a week to get on the board'}
        </span>
      </span>
      <span className="flex items-center text-[13px] font-semibold">
        Ranks <ChevronRight size={16} />
      </span>
    </Link>
  )
}
