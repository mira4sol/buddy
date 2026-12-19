import { Fragment } from 'react'
import { cn } from '#/lib/cn'
import { formatShortDay } from '#/lib/date'
import { shortCode } from '#/lib/labels'
import { useMyClass } from '#/hooks/me/useMe'
import { isReady, tickedIn } from '#/hooks/study/useTerm'
import { useToggleItem } from '#/hooks/study/useToggleItem'
import { Tag } from '#/components/ui/Tag'
import { AssessmentRow } from './AssessmentRow'
import { LectureTick } from './LectureTick'
import type { CourseSummary } from '#/hooks/study/useTerm'

type WeekListProps = { summary: CourseSummary; currentWeek: number; className?: string }

/** Every week of a course with its lectures, then any assessments that follow it. */
export const WeekList = ({ summary, currentWeek, className }: WeekListProps) => {
  const toggle = useToggleItem()
  const { weekXp, assessmentXp } = useMyClass()
  const { course, done, ticks } = summary
  return (
    <ol className={cn('flex flex-col gap-2', className)}>
      {course.weeks.map((week) => {
        const n = week.week
        const ready = isReady(week)
        const doneDay = done[n]
        const isNow = currentWeek > 0 && n === currentWeek
        const missed = currentWeek > 0 && ready && !doneDay && n < currentWeek
        const upcoming = !doneDay && !missed && !isNow
        return (
          <Fragment key={n}>
            <li
              className={cn(
                'flex gap-3 rounded-[18px] p-3 shadow-card transition-colors lg:gap-4 lg:p-3.5',
                isNow ? 'bg-hl-soft ring-1 ring-hl' : 'bg-surface',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 flex size-10 shrink-0 flex-col items-center justify-center rounded-xl text-[15px] font-bold leading-none lg:size-11',
                  doneDay ? 'bg-ink text-hl' : missed ? 'bg-behind-soft text-behind' : isNow ? 'bg-hl text-ink' : 'bg-surface-2 text-ink-3',
                )}
              >
                <span className="text-[8px] font-semibold uppercase tracking-[.08em] opacity-70">Wk</span>
                {n}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-ink-3">Week {n}</span>
                  {isNow ? <Tag tone="ink">This week</Tag> : null}
                  {missed ? <Tag className="bg-behind-soft text-behind">Missed</Tag> : null}
                  {ready ? (
                    <span className="ml-auto text-[11px] text-ink-3">
                      {doneDay ? `Done ${formatShortDay(doneDay)}` : `${tickedIn(week, ticks)}/${week.lectures.length} · +${week.xp ?? weekXp} XP`}
                    </span>
                  ) : null}
                </div>
                <div className={cn('mt-0.5 text-[15px] font-bold leading-5 lg:text-[16px]', upcoming && 'text-ink-2')}>
                  {week.title ?? <span className="font-medium italic text-ink-3">Not set up yet</span>}
                </div>
                {ready ? (
                  <ul className="mt-0.5">
                    {week.lectures.map((lecture, i) => (
                      <LectureTick key={lecture.id} course={course} week={week} index={i} ticks={ticks} due={isNow} muted={upcoming} />
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
            {ready
              ? week.assessments.map((assessment) => {
                  const label = `${shortCode(course.code)} ${assessment.title}`
                  return (
                    <AssessmentRow
                      key={assessment.id}
                      assessment={assessment}
                      week={n}
                      currentWeek={currentWeek}
                      ticks={ticks}
                      xp={assessment.xp ?? assessmentXp}
                      onToggle={() =>
                        toggle({ itemId: assessment.id, done: !(assessment.id in ticks), label, weekLabel: label })
                      }
                    />
                  )
                })
              : null}
          </Fragment>
        )
      })}
    </ol>
  )
}
