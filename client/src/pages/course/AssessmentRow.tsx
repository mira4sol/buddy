import { ClipboardCheck, ExternalLink } from 'lucide-react'
import { cn } from '#/lib/cn'
import { formatShortDay } from '#/lib/date'
import { assessmentKey } from '#/lib/sample-courses'
import { buttonClass } from '#/components/ui/Button'
import { Tag } from '#/components/ui/Tag'
import type { Assessment, CourseDoneLectures } from '#/types/study'
import { WeekCheck } from './WeekCheck'

type AssessmentRowProps = {
  assessment: Assessment
  /** The week it comes after. */
  week: number
  currentWeek: number
  lectures: CourseDoneLectures
  onToggle: () => void
}

/** The test or assignment between two weeks, ticked on its own. Due the week after its week. */
export const AssessmentRow = ({ assessment, week, currentWeek, lectures, onToggle }: AssessmentRowProps) => {
  const key = assessmentKey(week)
  const done = key in lectures
  const due = !done && currentWeek === week + 1
  const missed = !done && currentWeek > week + 1
  return (
    <li
      className={cn(
        'flex items-center gap-3 rounded-[18px] border border-dashed p-3 lg:gap-4 lg:p-3.5',
        due ? 'border-ink bg-hl-soft' : missed ? 'border-behind/40 bg-behind-soft/50' : 'border-line bg-surface',
      )}
    >
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl lg:size-11',
          done ? 'bg-ink text-hl' : missed ? 'bg-behind-soft text-behind' : 'bg-ink text-white',
        )}
      >
        <ClipboardCheck size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-ink-3">After week {week}</span>
          {due ? <Tag tone="ink">Due now</Tag> : null}
          {missed ? <Tag className="bg-behind-soft text-behind">Missed</Tag> : null}
          {done ? <span className="ml-auto text-[11px] text-ink-3">Done {formatShortDay(lectures[key])}</span> : null}
        </div>
        <div className={cn('text-[15px] font-bold leading-5', done && 'text-ink-3 line-through decoration-ink-3/60')}>
          {assessment.title}
        </div>
        {assessment.url ? (
          <a
            href={assessment.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass({ variant: 'soft', size: 'xs', className: 'mt-1.5' })}
          >
            <ExternalLink size={12} /> Open on LMS
          </a>
        ) : null}
      </div>
      <WeekCheck done={done} due={due} label={`${assessment.title}, after week ${week}`} onToggle={onToggle} />
    </li>
  )
}
