import { Link } from '@tanstack/react-router'
import { ArrowUp, ChevronDown, ChevronRight } from 'lucide-react'
import { behind, person, ranksMeta, weeklyTop, yourStars } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { useStudyStore } from '#/store/useStudyStore'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { LiveDot } from '#/components/ui/LiveDot'
import { PageTitle } from '#/components/ui/PageTitle'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Stars } from '#/components/ui/Stars'
import { StarReadersList } from './StarReadersList'
import { boardOptions } from './boardOptions'
import { useNudge } from './useNudge'

const podium = [weeklyTop[1], weeklyTop[0], weeklyTop[2]]
const blockHeight: Record<number, number> = { 1: 66, 2: 46, 3: 34 }
const scopes = [
  { value: 'students', label: 'Students' },
  { value: 'teams', label: 'Teams' },
  { value: 'department', label: 'My department' },
] as const

const LmsBoard = () => {
  const xp = useStudyStore((s) => s.xp)
  const rank = useStudyStore((s) => s.rank)
  const marked = useStudyStore((s) => s.marked)
  const { nudged, send } = useNudge()
  return (
    <>
      <SegmentedControl label="Rank" options={scopes} value="students" />

      <Card className="flex items-end gap-2.5 rounded-[26px] px-4 pt-5">
        {podium.map((row) => {
          const first = row.rank === 1
          return (
            <div key={row.rank} className="flex flex-1 flex-col items-center gap-1">
              <div className="relative">
                <Avatar src={person(row.who).avatar} size={first ? 74 : 58} ring={first ? 'var(--color-hl)' : 'var(--color-line)'} />
                <span className="absolute -bottom-2 left-1/2 flex size-[22px] -translate-x-1/2 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white ring-2 ring-white">
                  {row.rank}
                </span>
              </div>
              <span className="mt-2 text-[13px] font-semibold">{person(row.who).name}</span>
              <span className="text-[12px] text-ink-2">{formatNumber(row.xp)} XP</span>
              <div
                className="flex w-full items-center justify-center rounded-t-[14px] bg-gradient-to-b from-hl-soft to-white text-[22px] font-semibold text-ink/40"
                style={{ height: blockHeight[row.rank] }}
              >
                {row.rank}
              </div>
            </div>
          )
        })}
      </Card>

      <div className="flex items-center gap-3 rounded-[20px] bg-hl px-3.5 py-3">
        <span className="w-6 text-[17px] font-semibold">{rank}</span>
        <Avatar src={person('you').avatar} size={38} ring="var(--color-ink)" />
        <span className="flex-1">
          <span className="block text-[17px] font-semibold">You</span>
          <span className="block text-[12px]">{ranksMeta.weekItemsDone + (marked ? 1 : 0)} items done this week</span>
        </span>
        <span className="text-right">
          <span className="block text-[15px] font-semibold">{formatNumber(xp)} XP</span>
          <span className="flex items-center justify-end gap-0.5 text-[12px] font-semibold">
            <ArrowUp size={12} strokeWidth={3} aria-label="up" />
            {ranksMeta.rankUp}
          </span>
        </span>
      </div>

      <Card className="overflow-hidden">
        {weeklyTop.slice(3).map((row, i) => (
          <div key={row.rank} className={cn('flex items-center gap-3 px-3.5 py-3', i > 0 && 'border-t border-line')}>
            <span className="w-6 text-[15px] font-semibold text-ink-2">{row.rank}</span>
            <Avatar src={person(row.who).avatar} size={38} />
            <span className="flex-1">
              <span className="block text-[15px] font-semibold">{person(row.who).name}</span>
              <span className="block text-[12px] text-ink-2">{row.sub}</span>
            </span>
            <span className="text-[15px] font-semibold">{formatNumber(row.xp)}</span>
          </div>
        ))}
      </Card>

      <div className="flex items-center gap-2 pt-1">
        <LiveDot tone="behind" className="size-2" />
        <span className="flex-1 text-[17px] font-semibold">Needs a push</span>
        <span className="text-[12px] text-ink-2">No LMS activity in 5+ days</span>
      </div>
      <Card className="overflow-hidden">
        {behind.slice(0, 2).map((student, i) => {
          const sent = nudged[student.rank] === true
          return (
            <div key={student.rank} className={cn('flex items-center gap-3 px-3.5 py-3', i > 0 && 'border-t border-line')}>
              <span className="w-7 text-[12px] font-semibold text-ink-3">{student.rank}</span>
              <Avatar src={person(student.who).avatar} size={38} className="opacity-85" />
              <span className="flex-1">
                <span className="block text-[15px] font-semibold">{student.name}</span>
                <span className="block text-[12px] text-behind">{student.sub}</span>
              </span>
              <button
                type="button"
                onClick={() => send(student)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[13px] font-semibold',
                  sent ? 'bg-surface-2 text-ink-2' : 'bg-behind-soft text-behind',
                )}
              >
                {sent ? 'Sent' : student.action}
              </button>
            </div>
          )
        })}
      </Card>
    </>
  )
}

const StarsBoard = () => (
  <>
    <Link to="/ranks/stars" className="flex items-center gap-3 rounded-[22px] bg-ink p-4 text-left">
      <Stars n={yourStars.level} size={18} on="var(--color-hl)" off="var(--color-star-off-dark)" />
      <span className="flex-1">
        <span className="block text-[15px] font-semibold text-white">You are a {yourStars.title}</span>
        <span className="block text-[12px] text-white/65">
          {yourStars.pointsToNext} points to {yourStars.next}
        </span>
      </span>
      <ChevronRight size={18} className="text-hl" />
    </Link>
    <Eyebrow>Top readers this semester</Eyebrow>
    <StarReadersList />
    <p className="px-1 text-[12px] text-ink-2">Reader stars build up over the semester. The LMS board resets every week.</p>
  </>
)

export const RanksMobile = () => {
  const board = useStudyStore((s) => s.board)
  const setBoard = useStudyStore((s) => s.setBoard)
  return (
    <MobileScreen>
      <div className="flex items-end justify-between">
        <PageTitle eyebrow="All of Miva · This week" title="Ranks" />
        <span className="mb-1 flex items-center gap-1 rounded-full bg-surface py-1.5 pl-3 pr-2 text-[15px] font-semibold shadow-sm">
          This week <ChevronDown size={16} className="text-ink-2" />
        </span>
      </div>
      <div role="tablist" aria-label="Board" className="flex gap-6">
        {boardOptions.map((option) => {
          const active = board === option.value
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setBoard(option.value)}
              className={cn('flex flex-col gap-1.5 text-[15px]', active ? 'font-semibold text-ink' : 'font-medium text-ink-2')}
            >
              {option.label}
              <span className={cn('h-[3px] rounded', active ? 'bg-ink' : 'bg-transparent')} />
            </button>
          )
        })}
      </div>
      {board === 'lms' ? <LmsBoard /> : <StarsBoard />}
    </MobileScreen>
  )
}
