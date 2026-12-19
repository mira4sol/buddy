import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { plural } from '#/lib/labels'
import { Card } from '#/components/ui/Card'
import { Pill } from '#/components/ui/Pill'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { Tag } from '#/components/ui/Tag'
import type { CourseSummary, TermView } from '#/hooks/study/useTerm'

export const SemesterRingCard = ({ term }: { term: TermView }) => {
  const behind = term.summaries.reduce((sum, s) => sum + s.behindBy, 0)
  return (
    <Card className="flex items-center gap-4 rounded-[26px] p-[18px]">
      <ProgressRing pct={term.termPct} size={112} stroke={12}>
        <span className="text-[28px] font-bold">{percent(term.termPct)}</span>
        <span className="text-[12px] text-ink-2">done</span>
      </ProgressRing>
      <div className="flex flex-col items-start gap-1.5">
        <span className="text-[17px] font-semibold">
          {term.weeksDone} of {term.weeksTotal} weeks
        </span>
        <span className="text-[13px] text-ink-2">
          across {plural(term.summaries.length, 'course')} · all read up to week {term.readWeek}
        </span>
        {behind > 0 ? (
          <Tag className="bg-behind-soft text-behind">{plural(behind, 'week')} to catch up</Tag>
        ) : (
          <Pill>
            <Check size={12} strokeWidth={3} /> On track
          </Pill>
        )}
      </div>
    </Card>
  )
}

const standing = (s: CourseSummary) => {
  const read = `${s.doneCount} of ${s.course.weeks.length} weeks`
  return s.behindBy > 0 ? `${read} · ${s.behindBy} behind` : read
}

export const CourseProgressList = ({ term }: { term: TermView }) => (
  <Card className="overflow-hidden">
    {term.summaries.map((s, i) => {
      const behind = s.status === 'behind'
      return (
        <Link
          key={s.course.id}
          to="/courses/$courseId"
          params={{ courseId: s.course.id }}
          className={cn('flex items-center gap-3 px-3.5 py-3 hover:bg-paper', i > 0 && 'border-t border-line')}
        >
          <ProgressRing pct={s.pct} color={behind ? 'var(--color-behind)' : 'var(--color-ink)'} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">{s.course.title}</span>
            <span className={cn('block text-[12px]', behind ? 'text-behind' : 'text-ink-2')}>{standing(s)}</span>
          </span>
          <span className="text-[15px] font-semibold">{percent(s.pct)}</span>
        </Link>
      )
    })}
  </Card>
)
