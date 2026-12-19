import { Moon } from 'lucide-react'
import { starFactors, starLevels, yourStars } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Stars } from '#/components/ui/Stars'

export const StarsHeroCard = () => (
  <div className="flex flex-col gap-3 rounded-[26px] bg-ink p-5 shadow-dark-card">
    <Stars n={yourStars.level} size={28} on="var(--color-hl)" off="var(--color-star-off-dark)" />
    <div>
      <div className="text-[28px] font-bold tracking-[-0.6px] text-white">{yourStars.title}</div>
      <div className="text-[13px] text-white/70">
        Level {yourStars.level} of 5 · {yourStars.pointsToNext} points to {yourStars.next}
      </div>
    </div>
    <ProgressBar pct={yourStars.pct} height={8} trackClassName="bg-track-dark" fillClassName="bg-hl" label="Stars progress" />
    <div className="flex items-center gap-2.5">
      <Pill>
        <Moon size={13} /> {yourStars.type}
      </Pill>
      <span className="text-[12px] text-white/70">Most of your reading happens after 10 pm</span>
    </div>
  </div>
)

export const StarFactors = () => (
  <>
    <Eyebrow>What builds your stars</Eyebrow>
    <Card className="overflow-hidden">
      {starFactors.map((factor, i) => (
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

export const StarLevels = () => (
  <>
    <Eyebrow>Star levels</Eyebrow>
    <Card className="overflow-hidden">
      {starLevels.map((level, i) => {
        const yours = i + 1 === yourStars.level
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
