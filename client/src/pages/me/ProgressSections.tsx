import { Check, RefreshCw } from 'lucide-react'
import { courseProgress, semester } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { useToastStore } from '#/store/useToastStore'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { LiveDot } from '#/components/ui/LiveDot'
import { Pill } from '#/components/ui/Pill'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { useSemesterProgress } from './useSemesterProgress'

export const SyncButton = () => {
  const show = useToastStore((s) => s.show)
  return (
    <IconButton
      label="Sync with LMS"
      className="mb-1 shadow"
      onClick={() => show({ title: 'Synced with Miva LMS', sub: `Nothing new since ${semester.synced}` })}
    >
      <RefreshCw size={18} />
    </IconButton>
  )
}

export const SyncedLine = () => (
  <div className="-mt-1 flex items-center gap-1.5 text-[13px] text-ink-2">
    <LiveDot />
    Synced with Miva LMS · {semester.synced}
  </div>
)

export const SemesterRingCard = () => {
  const { done, pct } = useSemesterProgress()
  return (
    <Card className="flex items-center gap-4 rounded-[26px] p-[18px]">
      <ProgressRing pct={pct} size={112} stroke={12}>
        <span className="text-[28px] font-bold">{percent(pct)}</span>
        <span className="text-[12px] text-ink-2">done</span>
      </ProgressRing>
      <div className="flex flex-col items-start gap-1.5">
        <span className="text-[17px] font-semibold">
          {done} of {semester.totalItems} items
        </span>
        <span className="text-[13px] text-ink-2">marked done across {semester.courses} courses</span>
        <Pill>
          <Check size={12} strokeWidth={3} /> {semester.pace}
        </Pill>
      </div>
    </Card>
  )
}

export const CourseProgressList = () => (
  <Card className="overflow-hidden">
    {courseProgress.map((course, i) => (
      <div key={course.name} className={cn('flex items-center gap-3 px-3.5 py-3', i > 0 && 'border-t border-line')}>
        <ProgressRing pct={course.pct} color={course.behind ? 'var(--color-behind)' : 'var(--color-ink)'} />
        <span className="flex-1">
          <span className="block text-[15px] font-semibold">{course.name}</span>
          <span className={cn('block text-[12px]', course.behind ? 'text-behind' : 'text-ink-2')}>{course.sub}</span>
        </span>
        <span className="text-[15px] font-semibold">{percent(course.pct)}</span>
      </div>
    ))}
  </Card>
)
