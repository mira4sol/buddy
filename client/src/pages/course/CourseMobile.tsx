import { MobileScreen } from '#/components/layout/MobileScreen'
import { BackLink } from '#/components/ui/BackLink'
import { Eyebrow } from '#/components/ui/Eyebrow'
import type { Course } from '#/types/study'
import { CourseSummaryCard } from './CourseSummaryCard'
import { WeekList } from './WeekList'
import { useCourse } from './useCourse'

export const CourseMobile = ({ course }: { course: Course }) => {
  const { summary, currentWeek } = useCourse(course)
  return (
    <MobileScreen>
      <BackLink to="/courses" label="Courses" />
      <div>
        <Eyebrow>
          {course.code} · {course.units} {course.units === 1 ? 'unit' : 'units'}
        </Eyebrow>
        <h1 className="text-[26px] font-bold leading-8 tracking-[-0.6px]">{course.title}</h1>
      </div>
      <CourseSummaryCard summary={summary} currentWeek={currentWeek} />
      <section aria-label="Weeks">
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="text-[17px] font-semibold">Weeks</h2>
          <span className="text-[12px] text-ink-2">Tick when you finish it on the LMS</span>
        </div>
        <WeekList summary={summary} currentWeek={currentWeek} />
      </section>
    </MobileScreen>
  )
}
