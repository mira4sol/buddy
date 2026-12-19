import { Flame } from 'lucide-react'
import { cn } from '#/lib/cn'

type StreakChipProps = { days: number; best: number; className?: string }

/** Compact streak in the header: flame and day count. */
export const StreakChip = ({ days, best, className }: StreakChipProps) => (
  <span
    title={`${days}-day streak · best ${best}`}
    aria-label={`${days}-day streak, best ${best}`}
    className={cn('flex h-[38px] items-center gap-1 rounded-full bg-surface pl-2.5 pr-3 text-[15px] font-semibold shadow-card', className)}
  >
    <Flame size={17} className="text-ink" fill="var(--color-hl)" />
    {days}
  </span>
)
