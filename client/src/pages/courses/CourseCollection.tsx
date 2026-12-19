import { Card } from '#/components/ui/Card'
import type { CourseSummary } from '#/hooks/study/useTerm'
import { CourseCard, CourseRow } from './CourseCard'

type CourseCollectionProps = {
  summaries: Array<CourseSummary>
  currentWeek: number
  /** Grid of cards (desktop) or one list card (mobile). */
  layout: 'grid' | 'list'
}

/** Courses as cards or rows, in the order given (useTerm sorts by urgency). */
export const CourseCollection = ({ summaries, currentWeek, layout }: CourseCollectionProps) => {
  if (summaries.length === 0) {
    return <Card className="p-8 text-center text-[14px] text-ink-2">No courses here right now.</Card>
  }
  if (layout === 'grid') {
    return (
      <div className="grid grid-cols-3 gap-4 2xl:grid-cols-4">
        {summaries.map((s) => (
          <CourseCard key={s.course.id} summary={s} currentWeek={currentWeek} />
        ))}
      </div>
    )
  }
  return (
    <Card className="px-4 py-1">
      <ul className="divide-y divide-line">
        {summaries.map((s) => (
          <li key={s.course.id}>
            <CourseRow summary={s} currentWeek={currentWeek} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
