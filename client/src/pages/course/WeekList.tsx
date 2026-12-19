import { lectureKey } from '#/lib/sample-courses'
import { formatShortDay } from '#/lib/date'
import { cn } from '#/lib/cn'
import { Tag } from '#/components/ui/Tag'
import { lecturesDoneIn } from '#/hooks/useTerm'
import type { CourseSummary } from '#/hooks/useTerm'
import { weekItems } from '#/lib/lectures'
import { LectureLinks } from './LectureLinks'
import { WeekCheck } from './WeekCheck'
import { AssessmentRow } from './AssessmentRow'
import { useToggleAssessment, useToggleLecture } from './useToggleLecture'
import { Fragment } from 'react'

type WeekListProps = { summary: CourseSummary; currentWeek: number; className?: string }

/** All twelve weeks of a course, each with its lectures and a tick box per lecture. */
export const WeekList = ({ summary, currentWeek, className }: WeekListProps) => {
  const toggle = useToggleLecture()
  const toggleAssessment = useToggleAssessment()
  const { course, done, lectures } = summary
  return (
    <ol className={cn('flex flex-col gap-2', className)}>
      {course.weeks.map((courseWeek, i) => {
        const weekTitle = courseWeek.title
        const items = weekItems(courseWeek)
        const titleOnly = courseWeek.lectures.length === 0
        const week = i + 1
        const isDone = week in done
        const isNow = week === currentWeek
        const missed = !isDone && week < currentWeek
        const upcoming = !isDone && week > currentWeek
        const ticked = lecturesDoneIn(summary, week)
        return (
          <Fragment key={week}>
          <li
            className={cn(
              'flex gap-3 rounded-[18px] p-3 shadow-card transition-colors lg:gap-4 lg:p-3.5',
              isNow ? 'bg-hl-soft ring-1 ring-hl' : 'bg-surface',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex size-10 shrink-0 flex-col items-center justify-center rounded-xl text-[15px] font-bold leading-none lg:size-11',
                isDone && 'bg-ink text-hl',
                missed && 'bg-behind-soft text-behind',
                isNow && !isDone && 'bg-hl text-ink',
                upcoming && !isNow && 'bg-surface-2 text-ink-3',
              )}
            >
              <span className="text-[8px] font-semibold uppercase tracking-[.08em] opacity-70">Wk</span>
              {week}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-ink-3">Week {week}</span>
                {isNow ? <Tag tone="ink">This week</Tag> : null}
                {missed ? <Tag className="bg-behind-soft text-behind">Missed</Tag> : null}
                <span className="ml-auto text-[11px] text-ink-3">
                  {isDone
                    ? `Done ${formatShortDay(done[week])}`
                    : items.length > 1
                      ? `${ticked}/${items.length} lectures`
                      : null}
                </span>
              </div>
              <div
                className={cn(
                  'mt-0.5 text-[15px] font-bold leading-5 lg:text-[16px]',
                  upcoming && !isNow && 'text-ink-2',
                )}
              >
                {weekTitle}
              </div>
              <ul className="mt-0.5">
                {items.map((item, l) => {
                  const lecture = l + 1
                  const lectureDone = lectureKey(week, lecture) in lectures
                  return (
                    <li key={item.title} className="-mr-1.5 flex items-start gap-2">
                      <div className={cn('min-w-0 flex-1 pb-2', titleOnly ? 'pt-2' : 'pt-[13px]')}>
                        {titleOnly ? null : (
                          <div
                            className={cn(
                              'text-[14px] leading-[18px]',
                              upcoming && !isNow && !lectureDone && 'text-ink-2',
                              lectureDone && 'text-ink-3 line-through decoration-ink-3/60',
                            )}
                          >
                            {items.length > 1 ? (
                              <span className="mr-1.5 text-[11px] font-semibold text-ink-3">L{lecture}</span>
                            ) : null}
                            {item.title}
                          </div>
                        )}
                        <LectureLinks lecture={item} className={titleOnly ? undefined : 'mt-1.5'} />
                      </div>
                      <WeekCheck
                        done={lectureDone}
                        due={isNow}
                        label={titleOnly ? `Week ${week}: ${weekTitle}` : `Week ${week}, lecture ${lecture}: ${item.title}`}
                        onToggle={() => toggle(course.id, week, lecture)}
                      />
                    </li>
                  )
                })}
              </ul>
            </div>
          </li>
          {courseWeek.assessment ? (
            <AssessmentRow
              assessment={courseWeek.assessment}
              week={week}
              currentWeek={currentWeek}
              lectures={lectures}
              onToggle={() => toggleAssessment(course.id, week)}
            />
          ) : null}
          </Fragment>
        )
      })}
    </ol>
  )
}
