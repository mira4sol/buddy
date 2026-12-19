import { Link } from '@tanstack/react-router'
import { Check, ChevronDown, ChevronRight, PartyPopper } from 'lucide-react'
import { useState } from 'react'
import type React from 'react'
import { lectureKey, term } from '#/lib/sample-courses'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { weekItems } from '#/lib/lectures'
import { LectureLinks } from '#/pages/course/LectureLinks'
import { WeekCheck } from '#/pages/course/WeekCheck'
import { useToggleLecture } from '#/pages/course/useToggleLecture'
import { lecturesDoneIn } from '#/hooks/useTerm'
import { subjectCode } from '#/pages/courses/CourseCard'
import type { CourseSummary, useTerm } from '#/hooks/useTerm'

/** "MIVA-AIT 110" -> "AIT 110". */
export const shortCode = (code: string) => code.replace('MIVA-', '')

type Row = { summary: CourseSummary; week: number; missed: boolean; done: boolean }

/** Catch-up rows (first missed week per course), then this week's, then done. */
const rowsFor = (summaries: Array<CourseSummary>, currentWeek: number) => {
  const catchUp: Array<Row> = []
  const due: Array<Row> = []
  const done: Array<Row> = []
  for (const s of summaries) {
    if (s.behindBy > 0 && s.nextWeek !== null && s.nextWeek < currentWeek) {
      catchUp.push({ summary: s, week: s.nextWeek, missed: true, done: false })
    }
    const row = { summary: s, week: currentWeek, missed: false, done: s.currentDone }
    if (s.currentDone) done.push(row)
    else due.push(row)
  }
  return { catchUp, due, done }
}

/** One course-week in a tinted block: course tile, week title, then a tick box per lecture. */
const WeekGroup = ({ row }: { row: Row }) => {
  const toggle = useToggleLecture()
  const { course, lectures } = row.summary
  const week = course.weeks[row.week - 1]
  const items = weekItems(week)
  const titleOnly = week.lectures.length === 0
  const ticked = lecturesDoneIn(row.summary, row.week)
  return (
    <li className={cn('rounded-2xl p-3 pb-1.5', row.missed ? 'bg-behind-soft/60' : 'bg-paper')}>
      <Link to="/courses/$courseId" params={{ courseId: course.id }} className="flex items-center gap-3">
        <span
          className={cn(
            'flex h-9 min-w-10 shrink-0 items-center justify-center rounded-xl px-1.5 text-[10px] font-bold',
            row.missed ? 'bg-behind text-white' : 'bg-ink text-hl',
          )}
        >
          {subjectCode(course.code)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold leading-[19px]">{week.title}</span>
          <span className="block truncate text-[12px] text-ink-2">
            {shortCode(course.code)} · Week {row.week}
            {row.missed ? ' · missed' : ''}
          </span>
        </span>
        <span className="shrink-0 text-[12px] font-semibold text-ink-2">
          {ticked}/{items.length}
        </span>
        <ChevronRight size={15} className="-ml-1.5 shrink-0 text-ink-3" />
      </Link>
      <ul className="mt-1">
        {items.map((item, l) => {
          const lecture = l + 1
          const isDone = lectureKey(row.week, lecture) in lectures
          return (
            <li key={item.title} className="flex items-start gap-1">
              <WeekCheck
                done={isDone}
                due={!isDone && !row.missed}
                label={`${shortCode(course.code)} week ${row.week}, ${titleOnly ? week.title : `lecture ${lecture}: ${item.title}`}`}
                onToggle={() => toggle(course.id, row.week, lecture)}
                className="-ml-1"
              />
              <div className={cn('min-w-0 flex-1 pb-2', titleOnly ? 'pt-2' : 'pt-[13px]')}>
                {titleOnly ? null : (
                  <div
                    className={cn(
                      'text-[14px] leading-[18px] text-ink',
                      isDone && 'text-ink-3 line-through decoration-ink-3/60',
                    )}
                  >
                    {item.title}
                  </div>
                )}
                <LectureLinks lecture={item} className={titleOnly ? undefined : 'mt-1.5'} />
              </div>
            </li>
          )
        })}
      </ul>
    </li>
  )
}

/** Section label as a pill with its count: "● This week · 5 left". */
const SectionPill = ({ tone, children }: { tone: 'now' | 'behind'; children: React.ReactNode }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold',
      tone === 'now' ? 'bg-hl text-ink' : 'bg-behind text-white',
    )}
  >
    <span className={cn('size-1.5 rounded-full', tone === 'now' ? 'bg-ink' : 'bg-white')} />
    {children}
  </span>
)

type ThisWeekCardProps = { term: ReturnType<typeof useTerm>; className?: string }

/**
 * The main card on Home: how far through this week the student is, and the
 * checklist to tick (missed weeks first, finished ones folded away).
 */
export const ThisWeekCard = ({ term: t, className }: ThisWeekCardProps) => {
  const [showDone, setShowDone] = useState(false)
  const { catchUp, due, done } = rowsFor(t.summaries, t.currentWeek)
  const allDone = due.length === 0
  const weekPct = t.summaries.length ? done.length / t.summaries.length : 0

  return (
    <section
      aria-label={`Week ${t.currentWeek} checklist`}
      className={cn('overflow-hidden rounded-[24px] bg-surface shadow-hero', className)}
    >
      <div className={cn('flex items-center gap-4 p-5 lg:p-6', allDone ? 'bg-hl text-ink' : 'bg-ink text-white')}>
        <ProgressRing
          pct={weekPct}
          size={64}
          stroke={7}
          color={allDone ? 'var(--color-ink)' : 'var(--color-hl)'}
          track={allDone ? 'rgb(17 19 21 / .15)' : 'var(--color-track-dark)'}
        >
          {allDone ? (
            <PartyPopper size={22} />
          ) : (
            <span className="text-[15px] font-bold">
              {done.length}/{t.summaries.length}
            </span>
          )}
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className={cn('text-[11px] font-semibold uppercase tracking-[.06em]', allDone ? 'text-ink/60' : 'text-white/55')}>
            {term.name} · Week {t.currentWeek} of {term.weeks}
          </div>
          <h2 className="mt-0.5 text-[20px] font-bold leading-6 tracking-[-0.4px] lg:text-[24px] lg:leading-7">
            {allDone ? 'Week done. Nice work.' : `${due.length} ${due.length === 1 ? 'course' : 'courses'} left this week`}
          </h2>
          <div className={cn('mt-1 text-[12px]', allDone ? 'text-ink/70' : 'text-white/60')}>
            Semester {percent(t.termPct)} read · {t.weeksDone} of {t.weeksTotal} weeks
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 p-4 lg:p-5">
        {catchUp.length > 0 ? (
          <div>
            <SectionPill tone="behind">Catch up · {catchUp.length}</SectionPill>
            <ul className="mt-2.5 flex flex-col gap-2">
              {catchUp.map((row) => (
                <WeekGroup key={`${row.summary.course.id}-${row.week}`} row={row} />
              ))}
            </ul>
          </div>
        ) : null}

        {due.length > 0 ? (
          <div>
            <SectionPill tone="now">This week · {due.length} left</SectionPill>
            <ul className="mt-2.5 flex flex-col gap-2">
              {due.map((row) => (
                <WeekGroup key={row.summary.course.id} row={row} />
              ))}
            </ul>
          </div>
        ) : null}

        {done.length > 0 ? (
          <div>
            <button
              type="button"
              aria-expanded={showDone}
              onClick={() => setShowDone((v) => !v)}
              className="flex h-12 w-full items-center gap-3 rounded-2xl bg-surface-2 px-3 text-left transition hover:bg-segment"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-ink text-hl">
                <Check size={15} strokeWidth={3} />
              </span>
              <span className="flex-1 text-[14px] font-semibold">{done.length} done this week</span>
              <span className="flex items-center gap-1 text-[13px] font-semibold text-ink-2">
                {showDone ? 'Hide' : 'Show'}
                <ChevronDown size={16} className={cn('transition-transform', showDone && 'rotate-180')} />
              </span>
            </button>
            {showDone ? (
              <ul className="mt-2 flex flex-col gap-2">
                {done.map((row) => (
                  <WeekGroup key={row.summary.course.id} row={row} />
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
