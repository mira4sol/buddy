import { Link } from '@tanstack/react-router'
import { Check, ChevronRight } from 'lucide-react'
import { term } from '#/lib/sample-courses'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { Tag } from '#/components/ui/Tag'
import type { CourseSummary } from '#/hooks/useTerm'

/** "MIVA-AIT 110" -> "AIT", "MTH 102" -> "MTH": the short subject code. */
export const subjectCode = (code: string) => code.replace('MIVA-', '').split(' ')[0]

type StatusProps = { summary: CourseSummary; currentWeek: number }

export const CourseStatusTag = ({ summary, currentWeek }: StatusProps) => {
  if (summary.status === 'behind') {
    return <Tag className="bg-behind-soft text-behind">{summary.behindBy} behind</Tag>
  }
  if (summary.status === 'done') {
    return (
      <Tag tone="soft" className="gap-1">
        <Check size={11} strokeWidth={3} /> Wk {currentWeek}
      </Tag>
    )
  }
  return <Tag className="bg-hl text-ink">Wk {currentWeek} due</Tag>
}

type WeekDotsProps = { summary: CourseSummary; currentWeek: number; className?: string }

/** Twelve ticks, one per teaching week: done (ink), missed (red), now (lime). */
export const WeekDots = ({ summary, currentWeek, className }: WeekDotsProps) => (
  <ol aria-label={`${summary.doneCount} of ${term.weeks} weeks done`} className={cn('flex gap-[3px]', className)}>
    {Array.from({ length: term.weeks }, (_, i) => {
      const week = i + 1
      const done = week in summary.done
      const missed = !done && week < currentWeek
      return (
        <li
          key={week}
          className={cn(
            'h-1.5 flex-1 rounded-full',
            done ? 'bg-ink' : missed ? 'bg-behind/70' : 'bg-surface-2',
            week === currentWeek && !done && 'bg-hl ring-1 ring-ink/40',
          )}
        />
      )
    })}
  </ol>
)

const CourseRing = ({ summary, size }: { summary: CourseSummary; size: number }) => (
  <ProgressRing pct={summary.pct} size={size} stroke={size > 44 ? 5 : 4}>
    <span className="text-[11px] font-bold">{percent(summary.pct)}</span>
  </ProgressRing>
)

type CourseProps = { summary: CourseSummary; currentWeek: number; className?: string }

/** Desktop grid card: code, status, full title and a progress ring. */
export const CourseCard = ({ summary, currentWeek, className }: CourseProps) => {
  const { course } = summary
  return (
    <Link
      to="/courses/$courseId"
      params={{ courseId: course.id }}
      className={cn(
        'flex min-h-[170px] flex-col rounded-[22px] bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-hero',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-[30px] min-w-[30px] items-center justify-center rounded-lg bg-surface-2 px-1.5 text-[10px] font-bold text-ink-2">
          {subjectCode(course.code)}
        </span>
        <CourseStatusTag summary={summary} currentWeek={currentWeek} />
      </div>
      <div className="mt-3 text-[15px] font-semibold leading-[19px]">{course.title}</div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div className="text-[12px] text-ink-2">
          {course.code}
          <br />
          {summary.doneCount} of {term.weeks} weeks
        </div>
        <CourseRing summary={summary} size={48} />
      </div>
    </Link>
  )
}

/** Mobile list row: same facts as the card, one line per course, full title. */
export const CourseRow = ({ summary, currentWeek }: CourseProps) => {
  const { course } = summary
  return (
    <Link to="/courses/$courseId" params={{ courseId: course.id }} className="flex items-center gap-3 py-3">
      <CourseRing summary={summary} size={44} />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold leading-[18px]">{course.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-ink-2">
          {course.code.replace('MIVA-', '')}
          <CourseStatusTag summary={summary} currentWeek={currentWeek} />
        </span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-ink-3" />
    </Link>
  )
}
