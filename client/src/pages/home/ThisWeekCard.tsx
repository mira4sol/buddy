import { Link } from '@tanstack/react-router'
import { BookOpen, CalendarClock, Check, ChevronDown, ChevronRight, PartyPopper } from 'lucide-react'
import { useState } from 'react'
import type React from 'react'
import { cn } from '#/lib/cn'
import { daysBetween, formatShortDay, percent } from '#/lib/date'
import { plural, shortCode, subjectCode, termName } from '#/lib/labels'
import { isReady, tickedIn } from '#/hooks/study/useTerm'
import { EmptyState } from '#/components/ui/EmptyState'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { LectureTick } from '#/pages/course/LectureTick'
import type { CourseSummary, TermView } from '#/hooks/study/useTerm'

type Row = { summary: CourseSummary; week: number; missed: boolean; done: boolean }

/** Catch-up rows (first missed week per course), then this week's (or Week 1 head-start before resumption), then done. */
const rowsFor = (summaries: Array<CourseSummary>, currentWeek: number) => {
  const catchUp: Array<Row> = []
  const due: Array<Row> = []
  const done: Array<Row> = []
  const targetWeek = currentWeek > 0 ? currentWeek : 1
  for (const s of summaries) {
    if (currentWeek > 0 && s.behindBy > 0 && s.nextWeek !== null && s.nextWeek < currentWeek) {
      catchUp.push({ summary: s, week: s.nextWeek, missed: true, done: false })
    }
    // A week nobody has set up yet can't be read, so it isn't on the list.
    if (!s.course.weeks.some((w) => w.week === targetWeek && isReady(w))) continue
    const weekDone = targetWeek in s.done
    const row = { summary: s, week: targetWeek, missed: false, done: weekDone }
    if (weekDone) done.push(row)
    else due.push(row)
  }
  return { catchUp, due, done }
}

/** One course-week in a tinted block: course tile, week title, then a tick box per lecture. */
const WeekGroup = ({ row, upcoming = false }: { row: Row; upcoming?: boolean }) => {
  const { course, ticks } = row.summary
  const week = course.weeks[row.week - 1]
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
            {row.missed ? ' · missed' : upcoming ? ' · upcoming' : ''}
          </span>
        </span>
        <span className="shrink-0 text-[12px] font-semibold text-ink-2">
          {tickedIn(week, ticks)}/{week.lectures.length}
        </span>
        <ChevronRight size={15} className="-ml-1.5 shrink-0 text-ink-3" />
      </Link>
      <ul className="mt-1">
        {week.lectures.map((lecture, i) => (
          <LectureTick key={lecture.id} course={course} week={week} index={i} ticks={ticks} due={!row.missed && !upcoming} checkFirst />
        ))}
      </ul>
    </li>
  )
}

/** Section label as a pill with its count: "● This week · 5 left". */
const SectionPill = ({ tone, children }: { tone: 'now' | 'behind' | 'upcoming'; children: React.ReactNode }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold',
      tone === 'now' ? 'bg-hl text-ink' : tone === 'behind' ? 'bg-behind text-white' : 'bg-surface-2 text-ink',
    )}
  >
    <span className={cn('size-1.5 rounded-full', tone === 'behind' ? 'bg-white' : 'bg-ink')} />
    {children}
  </span>
)

type ThisWeekCardProps = { term: TermView; className?: string }

/**
 * The main card on Home: before resumption, shows a countdown and optional Week 1
 * head-start; during the semester, shows missed weeks, this week's checklist, and done.
 */
export const ThisWeekCard = ({ term: t, className }: ThisWeekCardProps) => {
  const [showDone, setShowDone] = useState(false)
  const isUpcoming = t.currentWeek === 0
  const daysUntilStart = isUpcoming ? Math.max(1, daysBetween(t.today, t.startsOn)) : 0
  const { catchUp, due, done } = rowsFor(t.summaries, t.currentWeek)
  const total = due.length + done.length

  if (total + catchUp.length === 0) {
    return (
      <EmptyState
        icon={isUpcoming ? CalendarClock : BookOpen}
        title={
          t.summaries.length === 0
            ? 'No courses yet'
            : isUpcoming
              ? `Semester starts ${formatShortDay(t.startsOn)}`
              : `Week ${t.currentWeek} isn’t set up yet`
        }
      >
        {isUpcoming
          ? `${termName(t)} begins in ${plural(daysUntilStart, 'day')} (${formatShortDay(t.startsOn)} – ${formatShortDay(t.endsOn)}). You’re right on schedule.`
          : 'Your class rep or a moderator adds each course and its weekly lectures. They show up here straight away.'}
      </EmptyState>
    )
  }

  const allDone = !isUpcoming && due.length === 0
  const weekPct = total ? done.length / total : 1
  const countdownText =
    daysUntilStart === 1 ? 'Semester starts tomorrow' : `Semester starts in ${plural(daysUntilStart, 'day')}`

  return (
    <section
      aria-label={isUpcoming ? 'Upcoming semester checklist' : `Week ${t.currentWeek} checklist`}
      className={cn('overflow-hidden rounded-[24px] bg-surface shadow-hero', className)}
    >
      <div className={cn('flex items-center gap-4 p-5 lg:p-6', allDone ? 'bg-hl text-ink' : 'bg-ink text-white')}>
        <ProgressRing
          pct={isUpcoming ? t.termPct : weekPct}
          size={64}
          stroke={7}
          color={allDone ? 'var(--color-ink)' : 'var(--color-hl)'}
          track={allDone ? 'rgb(17 19 21 / .15)' : 'var(--color-track-dark)'}
        >
          {isUpcoming ? (
            <CalendarClock size={22} className="text-hl" />
          ) : allDone ? (
            <PartyPopper size={22} />
          ) : (
            <span className="text-[15px] font-bold">
              {done.length}/{total}
            </span>
          )}
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className={cn('text-[11px] font-semibold uppercase tracking-[.06em]', allDone ? 'text-ink/60' : 'text-white/55')}>
            {isUpcoming
              ? `${termName(t)} · Starts ${formatShortDay(t.startsOn)}`
              : `${termName(t)} · Week ${t.currentWeek} of ${t.weeks}`}
          </div>
          <h2 className="mt-0.5 text-[20px] font-bold leading-6 tracking-[-0.4px] lg:text-[24px] lg:leading-7">
            {isUpcoming
              ? countdownText
              : allDone
                ? 'Week done. Nice work.'
                : `${plural(due.length, 'course')} left this week`}
          </h2>
          <div className={cn('mt-1 text-[12px]', allDone ? 'text-ink/70' : 'text-white/60')}>
            {isUpcoming ? (
              <>
                {formatShortDay(t.startsOn)} – {formatShortDay(t.endsOn)} ·{' '}
                {t.weeksDone > 0 ? `${percent(t.termPct)} read ahead` : 'Nothing overdue — get a head start on Week 1 below'}
              </>
            ) : (
              <>
                {t.readWeek > 0 ? `All courses read up to week ${t.readWeek}` : 'Finish week 1 of every course to reach week 1'} ·{' '}
                {percent(t.termPct)} of the semester
              </>
            )}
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
            <SectionPill tone={isUpcoming ? 'upcoming' : 'now'}>
              {isUpcoming ? `Head start · Week 1 (${due.length})` : `This week · ${due.length} left`}
            </SectionPill>
            <ul className="mt-2.5 flex flex-col gap-2">
              {due.map((row) => (
                <WeekGroup key={row.summary.course.id} row={row} upcoming={isUpcoming} />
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
              <span className="flex-1 text-[14px] font-semibold">
                {done.length} {isUpcoming ? 'read ahead' : 'done this week'}
              </span>
              <span className="flex items-center gap-1 text-[13px] font-semibold text-ink-2">
                {showDone ? 'Hide' : 'Show'}
                <ChevronDown size={16} className={cn('transition-transform', showDone && 'rotate-180')} />
              </span>
            </button>
            {showDone ? (
              <ul className="mt-2 flex flex-col gap-2">
                {done.map((row) => (
                  <WeekGroup key={row.summary.course.id} row={row} upcoming={isUpcoming} />
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
