import { useQuery } from '@tanstack/react-query'
import { Flame, Sparkles, Zap } from 'lucide-react'
import { useEffect, useState } from 'react'
import type React from 'react'
import { formatNumber } from '#/lib/date'
import { plural } from '#/lib/labels'
import { meQueries } from '#/hooks/me/queries'
import { Coin } from '#/components/ui/Coin'

type Particle = {
  tx: string
  ty: string
  rot: string
  color: string
  size: number
  rounded: boolean
  delay: string
}

const PARTICLES: ReadonlyArray<Particle> = [
  { tx: '-88px', ty: '-74px', rot: '-140deg', color: '#d9f24a', size: 10, rounded: true, delay: '0.08s' },
  { tx: '86px', ty: '-78px', rot: '160deg', color: '#d9f24a', size: 9, rounded: false, delay: '0.1s' },
  { tx: '-104px', ty: '-14px', rot: '-90deg', color: '#ffffff', size: 7, rounded: true, delay: '0.14s' },
  { tx: '108px', ty: '-18px', rot: '110deg', color: '#f2f9d2', size: 8, rounded: false, delay: '0.12s' },
  { tx: '-64px', ty: '-102px', rot: '-180deg', color: '#ff9f43', size: 7, rounded: false, delay: '0.11s' },
  { tx: '58px', ty: '-104px', rot: '190deg', color: '#ffffff', size: 6, rounded: true, delay: '0.09s' },
  { tx: '-84px', ty: '54px', rot: '-120deg', color: '#f2f9d2', size: 8, rounded: false, delay: '0.15s' },
  { tx: '84px', ty: '52px', rot: '140deg', color: '#d9f24a', size: 8, rounded: true, delay: '0.13s' },
  { tx: '-28px', ty: '-108px', rot: '-60deg', color: '#d9f24a', size: 6, rounded: true, delay: '0.16s' },
  { tx: '24px', ty: '-110px', rot: '75deg', color: '#ff9f43', size: 7, rounded: true, delay: '0.12s' },
  { tx: '-42px', ty: '72px', rot: '-150deg', color: '#ffffff', size: 6, rounded: false, delay: '0.17s' },
  { tx: '44px', ty: '70px', rot: '125deg', color: '#ff9f43', size: 6, rounded: false, delay: '0.16s' },
]

/** Counts smoothly from 0 up to target over ~450ms for the XP pop-in effect. */
const useCountUp = (target: number) => {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (target <= 0) return
    let raf = 0
    const start = performance.now()
    const duration = 450
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      setValue(Math.max(1, Math.round(eased * target)))
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return value
}

type DailyCheckInModalProps = {
  xp: number
  hasClass: boolean
  onClose: () => void
}

/** Duolingo-style daily check-in celebration shown once on the first open of the day. */
export const DailyCheckInModal = ({ xp, hasClass, onClose }: DailyCheckInModalProps) => {
  const { data: stats } = useQuery({ ...meQueries.stats(), enabled: hasClass })
  const displayXp = useCountUp(xp)
  const [barReady, setBarReady] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setBarReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const span = stats ? Math.max(1, stats.nextLevelXp - stats.levelXp) : 1
  const beforePct = stats ? Math.max(0, Math.min(1, (stats.xp - xp - stats.levelXp) / span)) : 0
  const afterPct = stats ? Math.max(0, Math.min(1, (stats.xp - stats.levelXp) / span)) : 0
  const barPct = barReady ? afterPct : beforePct

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-checkin-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-[6px] animate-checkin-fade"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[380px] overflow-hidden rounded-[28px] bg-ink px-6 pb-6 pt-8 text-center text-white shadow-dark-card animate-checkin-pop"
      >
        {/* Ambient lime glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-12 size-44 -translate-x-1/2 rounded-full bg-hl/20 blur-3xl"
        />

        {/* Hero emblem + burst particles */}
        <div className="relative mx-auto flex size-24 items-center justify-center">
          <span
            aria-hidden
            className="pointer-events-none absolute inset-1 rounded-[26px] border-2 border-hl/70 animate-checkin-ring"
          />
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              aria-hidden
              style={
                {
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  animationDelay: p.delay,
                } as React.CSSProperties
              }
              className={`pointer-events-none absolute left-1/2 top-1/2 -ml-1 -mt-1 animate-confetti ${p.rounded ? 'rounded-full' : 'rounded-[2px]'}`}
            />
          ))}
          <div className="relative flex size-20 items-center justify-center rounded-[24px] bg-hl text-ink shadow-[0_12px_32px_rgba(217,242,74,0.35)] animate-checkin-badge">
            <Zap size={38} fill="var(--color-ink)" strokeWidth={2.2} />
          </div>
        </div>

        {/* Reward copy */}
        <div className="relative mt-5 animate-checkin-rise">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[.08em] text-hl">
            <Sparkles size={12} /> Daily check-in
          </div>
          <div className="mt-3 text-[42px] font-extrabold leading-none tracking-[-1.2px] text-hl">
            +{formatNumber(displayXp)} XP
          </div>
          <h2 id="daily-checkin-title" className="mt-2 text-[22px] font-bold tracking-[-0.4px]">
            You showed up today!
          </h2>
          <p className="mt-1 text-[13px] leading-5 text-white/65">
            Earned for opening Buddy today. Tick a lecture to keep your study streak moving.
          </p>
        </div>

        {/* Live XP bar filling up */}
        {stats ? (
          <div className="relative mt-6 rounded-2xl bg-white/[0.07] p-4 text-left animate-checkin-rise">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="font-semibold text-white">Level {stats.level}</span>
              <span className="text-white/60">
                {formatNumber(Math.max(0, stats.nextLevelXp - stats.xp))} XP to Level {stats.level + 1}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div
                style={{ width: `${Math.max(4, Math.round(barPct * 100))}%` }}
                className="h-full rounded-full bg-hl transition-[width] duration-700 ease-out"
              />
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[12px] text-white/80">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Flame
                  size={14}
                  fill={stats.streak.current > 0 ? 'var(--color-hl)' : 'none'}
                  className={stats.streak.current > 0 ? 'text-hl' : 'text-white/50'}
                />
                {plural(stats.streak.current, 'day')} streak
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Coin className="size-4" />
                {formatNumber(stats.coins)} {stats.coins === 1 ? 'coin' : 'coins'}
              </span>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="relative mt-6 flex h-12 w-full items-center justify-center rounded-full bg-hl text-[15px] font-bold text-ink transition hover:brightness-95 active:scale-[.98]"
        >
          Let’s study
        </button>
      </div>
    </div>
  )
}
