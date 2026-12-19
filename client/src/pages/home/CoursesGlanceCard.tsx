import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { courses } from '#/lib/sample-courses'
import { cn } from '#/lib/cn'
import { Card } from '#/components/ui/Card'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { CourseStatusTag } from '#/pages/courses/CourseCard'
import type { CourseSummary } from '#/hooks/useTerm'
import { shortCode } from './ThisWeekCard'

type CoursesGlanceCardProps = {
  summaries: Array<CourseSummary>
  currentWeek: number
  className?: string
}

/** Desktop Home: one slim row per course and a link to the Courses page. */
export const CoursesGlanceCard = ({ summaries, currentWeek, className }: CoursesGlanceCardProps) => (
  <Card className={cn('p-5', className)}>
    <div className="flex items-center justify-between">
      <h2 className="text-[17px] font-semibold">Your courses</h2>
      <Link to="/courses" className="flex items-center gap-1 text-[13px] font-semibold">
        All {courses.length} <ArrowRight size={14} />
      </Link>
    </div>
    <ul className="mt-2">
      {summaries.map((s) => (
        <li key={s.course.id}>
          <Link
            to="/courses/$courseId"
            params={{ courseId: s.course.id }}
            className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-paper"
          >
            <ProgressRing pct={s.pct} size={26} stroke={3.5} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold">{s.course.title}</span>
              <span className="block text-[11px] text-ink-3">{shortCode(s.course.code)}</span>
            </span>
            <CourseStatusTag summary={s} currentWeek={currentWeek} />
          </Link>
        </li>
      ))}
    </ul>
  </Card>
)
