import { CalendarCheck, Flame, Trophy } from 'lucide-react'
import { cn } from '#/lib/cn'
import { BrandMark } from '#/components/layout/BrandMark'
import type React from 'react'

const perks = [
  { icon: CalendarCheck, text: 'Tick off each week’s lectures as you finish them' },
  { icon: Flame, text: 'Earn XP for every week, assessment and day you show up' },
  { icon: Trophy, text: 'Climb the class board with your study group' },
]

/** Twelve teaching weeks filling up: the product in one picture. */
const WeekTiles = () => (
  <ol aria-hidden className="grid max-w-[420px] grid-cols-6 gap-2">
    {Array.from({ length: 12 }, (_, i) => (
      <li
        key={i}
        className={cn(
          'flex aspect-square items-center justify-center rounded-2xl text-[15px] font-bold',
          i < 4 ? 'bg-hl text-ink' : i === 4 ? 'text-hl ring-2 ring-inset ring-hl' : 'bg-white/[.06] text-white/30',
        )}
      >
        {i + 1}
      </li>
    ))}
  </ol>
)

type AuthLayoutProps = {
  eyebrow: string
  /** Headline on the dark panel. */
  headline: React.ReactNode
  children: React.ReactNode
}

/** Login, join and setup: a dark panel with the promise, and the form beside it (below it on mobile). */
export const AuthLayout = ({ eyebrow, headline, children }: AuthLayoutProps) => (
  <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
    <section className="relative flex flex-col overflow-hidden bg-ink px-6 pb-16 pt-[calc(env(safe-area-inset-top)+24px)] text-white lg:sticky lg:top-0 lg:h-dvh lg:px-14 lg:py-12">
      <span aria-hidden className="pointer-events-none absolute -right-32 -top-40 size-[420px] rounded-full bg-hl/10 blur-2xl" />
      <div className="[&_*]:text-inherit [&_.bg-ink]:bg-white/10">
        <BrandMark />
      </div>
      <div className="relative mt-10 flex flex-col gap-8 lg:my-auto lg:gap-10">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[.08em] text-hl">{eyebrow}</div>
          <h1 className="mt-3 max-w-[520px] text-[34px] font-bold leading-[39px] tracking-[-1px] lg:text-[54px] lg:leading-[58px] lg:tracking-[-1.8px]">
            {headline}
          </h1>
        </div>
        <div className="hidden lg:block">
          <WeekTiles />
        </div>
        <ul className="hidden flex-col gap-3 lg:flex">
          {perks.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-[14px] text-white/75">
              <Icon size={17} className="text-hl" /> {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
    <main className="relative -mt-8 rounded-t-[32px] bg-paper px-5 pb-12 pt-8 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:rounded-none lg:px-12 lg:py-12">
      <div className="mx-auto w-full max-w-[440px] animate-screen-in">{children}</div>
    </main>
  </div>
)
