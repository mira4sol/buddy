import { BreadcrumbBar } from '#/pages/school/BreadcrumbBar'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { Eyebrow } from '#/components/ui/Eyebrow'
import type { Course } from '#/types/study'
import { CourseSummaryCard } from './CourseSummaryCard'
import { WeekList } from './WeekList'
import { useCourse } from './useCourse'

export const CourseDesktop = ({ course }: { course: Course }) => {
  const { summary, currentWeek } = useCourse(course)
  return (
    <DesktopPage>
      <BreadcrumbBar back="/courses" crumbs={[{ label: 'Courses', to: '/courses' }, { label: course.code }]} />
      <div className="mt-6">
        <Eyebrow>
          {course.code} · {course.units} {course.units === 1 ? 'unit' : 'units'}
        </Eyebrow>
        <h1 className="max-w-[760px] text-[32px] font-bold leading-10 tracking-[-0.7px]">{course.title}</h1>
      </div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Weeks">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[20px] font-semibold">Weeks</h2>
            <span className="text-[13px] text-ink-2">Tick a week once you finish it on the LMS</span>
          </div>
          <WeekList summary={summary} currentWeek={currentWeek} />
        </section>
        <CourseSummaryCard summary={summary} currentWeek={currentWeek} className="xl:sticky xl:top-7 xl:mt-[42px]" />
      </div>
    </DesktopPage>
  )
}
