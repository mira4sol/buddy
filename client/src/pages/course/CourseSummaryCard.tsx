import { weekItems } from '#/lib/lectures'
import { lectureReward, term } from '#/lib/sample-courses'
import { percent } from '#/lib/date'
import { cn } from '#/lib/cn'
import { Card } from '#/components/ui/Card'
import { Pill } from '#/components/ui/Pill'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { Tag } from '#/components/ui/Tag'
import { WeekDots } from '#/pages/courses/CourseCard'
import type { CourseSummary } from '#/hooks/useTerm'

type CourseSummaryCardProps = { summary: CourseSummary; currentWeek: number; className?: string }

/** Course progress at a glance: ring, week ticks and where the student stands. */
export const CourseSummaryCard = ({ summary, currentWeek, className }: CourseSummaryCardProps) => {
  const { course } = summary
  const standing =
    summary.status === 'behind'
      ? `${summary.behindBy} ${summary.behindBy === 1 ? 'week' : 'weeks'} behind`
      : summary.status === 'done'
        ? `Week ${currentWeek} done`
        : `Week ${currentWeek} due`
  return (
    <Card className={cn('flex flex-col gap-4 p-5', className)}>
      <div className="flex items-center gap-4">
        <ProgressRing pct={summary.pct} size={76} stroke={8} color="var(--color-ink)">
          <span className="text-[17px] font-bold">{percent(summary.pct)}</span>
        </ProgressRing>
        <div className="min-w-0">
          <div className="text-[22px] font-bold leading-7">
            {summary.doneCount}
            <span className="text-ink-3"> / {term.weeks}</span>
          </div>
          <div className="text-[13px] text-ink-2">weeks done</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {summary.status === 'behind' ? (
              <Tag className="bg-behind-soft text-behind">{standing}</Tag>
            ) : summary.status === 'done' ? (
              <Tag tone="ink">{standing}</Tag>
            ) : (
              <Pill className="px-2 py-0.5 text-[11px]">{standing}</Pill>
            )}
            <Tag>{course.kind}</Tag>
          </div>
        </div>
      </div>
      <WeekDots summary={summary} currentWeek={currentWeek} />
      <dl className="grid grid-cols-4 gap-2 border-t border-line pt-4 text-center">
        <div>
          <dt className="text-[11px] text-ink-2">Units</dt>
          <dd className="text-[15px] font-semibold">{course.units}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-2">Per lecture</dt>
          <dd className="text-[15px] font-semibold">+{lectureReward.xp} XP</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-2">Week now</dt>
          <dd className="text-[15px] font-semibold">{currentWeek}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-ink-2">Lectures</dt>
          <dd className="text-[15px] font-semibold">{course.weeks.flatMap(weekItems).length}</dd>
        </div>
      </dl>
    </Card>
  )
}
