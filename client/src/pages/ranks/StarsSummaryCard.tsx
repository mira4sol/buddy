import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useMyStats } from '#/hooks/me/useMe'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Stars } from '#/components/ui/Stars'
import { starsLine } from '#/pages/stars/StarsSections'

/** Dark "Your reader stars" card on the ranks screen; opens the full breakdown. */
export const StarsSummaryCard = () => {
  const { stars } = useMyStats()
  return (
    <Link to="/ranks/stars" className="flex flex-col gap-3 rounded-[22px] bg-ink p-5 text-white">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[.06em] text-white/50">Your reader stars</span>
        <Stars n={stars.level} size={14} on="var(--color-hl)" off="var(--color-star-off-dark)" />
      </div>
      <div>
        <div className="flex items-center text-[28px] font-bold leading-8 tracking-[-0.6px]">
          {stars.title} <ChevronRight size={20} className="text-hl" />
        </div>
        <div className="mt-1 text-[12px] text-white/70">{starsLine(stars)}</div>
      </div>
      <ProgressBar pct={stars.pct} trackClassName="bg-track-dark" fillClassName="bg-hl" label="Stars progress" />
      <div className="flex items-center gap-2.5">
        <Pill className="px-2 py-0.5">{stars.type}</Pill>
        <span className="text-[12px] text-white/70">{stars.typeDetail}</span>
      </div>
    </Link>
  )
}
