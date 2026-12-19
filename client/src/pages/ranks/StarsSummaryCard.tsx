import { yourStars } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Stars } from '#/components/ui/Stars'

type StarsSummaryCardProps = { className?: string }

/** Dark "Your reader stars" card on the desktop ranks screen. */
export const StarsSummaryCard = ({ className }: StarsSummaryCardProps) => (
  <div className={cn('flex flex-col gap-3 rounded-[22px] bg-ink p-5 text-white', className)}>
    <div className="flex items-center justify-between">
      <span className="text-[10px] font-semibold uppercase tracking-[.06em] text-white/50">Your reader stars</span>
      <Stars n={yourStars.level} size={14} on="var(--color-hl)" off="var(--color-star-off-dark)" />
    </div>
    <div>
      <div className="text-[28px] font-bold leading-8 tracking-[-0.6px]">{yourStars.title}</div>
      <div className="mt-1 text-[12px] text-white/70">
        Level {yourStars.level} of 5 · {yourStars.pointsToNext} points to {yourStars.next}
      </div>
    </div>
    <ProgressBar pct={yourStars.pct} trackClassName="bg-track-dark" fillClassName="bg-hl" label="Stars progress" />
    <div className="flex items-center gap-2.5">
      <Pill className="px-2 py-0.5">{yourStars.type}</Pill>
      <span className="text-[12px] text-white/70">{yourStars.typeDetail}</span>
    </div>
  </div>
)
