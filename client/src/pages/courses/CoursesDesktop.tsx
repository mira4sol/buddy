import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { HeaderActions } from '#/components/layout/HeaderActions'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { useTerm } from '#/hooks/useTerm'
import { CourseCollection } from './CourseCollection'
import { SemesterSummaryCard } from './SemesterSummaryCard'
import { useCourseFilter } from './useCourseFilter'

export const CoursesDesktop = () => {
  const term = useTerm()
  const { filter, setFilter, options, visible } = useCourseFilter(term.summaries)
  return (
    <DesktopPage>
      <DesktopHeader eyebrow="This semester" title="Courses" actions={<HeaderActions />} />
      <SemesterSummaryCard term={term} />
      <div className="mb-4 mt-8 flex items-center justify-between gap-4">
        <h2 className="text-[20px] font-semibold">Your courses</h2>
        <SegmentedControl
          label="Filter courses"
          options={options}
          value={filter}
          onChange={setFilter}
          className="w-[400px]"
          itemClassName="whitespace-nowrap"
        />
      </div>
      <CourseCollection summaries={visible} currentWeek={term.currentWeek} layout="grid" />
    </DesktopPage>
  )
}
