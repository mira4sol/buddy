import { BookOpenText } from 'lucide-react'
import { useMyStats } from '#/hooks/me/useMe'
import { cn } from '#/lib/cn'
import { plural } from '#/lib/labels'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Stars } from '#/components/ui/Stars'
import type { ReaderStars } from '#/types/api'

const starLevels = ['Fresher', 'Reader', 'Scholar', 'Bookworm', 'Legend']

/** "Level 2 of 5 · 12 points to Scholar" */
export const starsLine = ({ level, next, pointsToNext }: ReaderStars) =>
  next ? `Level ${level} of 5 · ${plural(pointsToNext, 'point')} to ${next}` : 'Top level reached'

const HeroCard = ({ stars }: { stars: ReaderStars }) => (
  <div className="flex flex-col gap-3 rounded-[26px] bg-ink p-5 shadow-dark-card">
    <Stars n={stars.level} size={28} on="var(--color-hl)" off="var(--color-star-off-dark)" />
    <div>
      <div className="text-[28px] font-bold tracking-[-0.6px] text-white">{stars.title}</div>
      <div className="text-[13px] text-white/70">
        {starsLine(stars)}
      </div>
    </div>
    <ProgressBar pct={stars.pct} height={8} trackClassName="bg-track-dark" fillClassName="bg-hl" label="Stars progress" />
    <div className="flex items-center gap-2.5">
      <Pill>
        <BookOpenText size={13} /> {stars.type}
      </Pill>
      <span className="text-[12px] text-white/70">{stars.typeDetail}</span>
    </div>
  </div>
)

export const StarsHeroCard = () => <HeroCard stars={useMyStats().stars} />

export const StarFactors = () => (
  <>
    <Eyebrow>What builds your stars</Eyebrow>
    <Card className="overflow-hidden">
      {useMyStats().stars.factors.map((factor, i) => (
        <div key={factor.label} className={cn('flex flex-col gap-2 px-4 py-3', i > 0 && 'border-t border-line')}>
          <div className="flex items-center justify-between">
            <span className="text-[15px] font-semibold">{factor.label}</span>
            <span className="text-[12px] text-ink-2">{factor.detail}</span>
          </div>
          <ProgressBar pct={factor.pct} label={factor.label} />
        </div>
      ))}
    </Card>
  </>
)

export const StarLevels = () => {
  const { level: mine } = useMyStats().stars
  return (
  <>
    <Eyebrow>Star levels</Eyebrow>
    <Card className="overflow-hidden">
      {starLevels.map((level, i) => {
        const yours = i + 1 === mine
        return (
          <div
            key={level}
            className={cn('flex items-center gap-3 px-4 py-2.5', i > 0 && 'border-t border-line', yours && 'bg-hl')}
          >
            <Stars n={i + 1} size={14} />
            <span className={cn('flex-1 text-[15px]', yours ? 'font-semibold' : 'font-medium')}>{level}</span>
            {yours && <span className="text-[12px] font-semibold">You</span>}
          </div>
        )
      })}
    </Card>
  </>
  )
}
