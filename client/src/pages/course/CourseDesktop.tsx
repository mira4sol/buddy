import { BreadcrumbBar } from '#/components/layout/BreadcrumbBar'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { plural } from '#/lib/labels'
import type { CourseSummary } from '#/hooks/study/useTerm'
import { CourseSummaryCard } from './CourseSummaryCard'
import { WeekList } from './WeekList'

export const CourseDesktop = ({ summary, currentWeek }: { summary: CourseSummary; currentWeek: number }) => {
  const { course } = summary
  return (
    <DesktopPage>
      <BreadcrumbBar back="/courses" crumbs={[{ label: 'Courses', to: '/courses' }, { label: course.code }]} />
      <div className="mt-6">
        <Eyebrow>
          {course.code} · {plural(course.units, 'unit')}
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
