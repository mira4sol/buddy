import { MobileScreen } from '#/components/layout/MobileScreen'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { PageTitle } from '#/components/ui/PageTitle'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { termName } from '#/lib/labels'
import { useMyStats } from '#/hooks/me/useMe'
import { useTerm } from '#/hooks/study/useTerm'
import { CourseCollection } from './CourseCollection'
import { SemesterSummaryCard } from './SemesterSummaryCard'
import { useCourseFilter } from './useCourseFilter'

export const CoursesMobile = () => {
  const coins = useMyStats().coins
  const term = useTerm()
  const { filter, setFilter, options, visible } = useCourseFilter(term.summaries)
  return (
    <MobileScreen>
      <div className="flex items-end justify-between">
        <PageTitle eyebrow={termName(term)} title="Courses" />
        <CoinBalance coins={coins} className="mb-1" />
      </div>
      <SemesterSummaryCard term={term} />
      <SegmentedControl
        label="Filter courses"
        options={options}
        value={filter}
        onChange={setFilter}
        itemClassName="whitespace-nowrap text-[12px]"
      />
      <CourseCollection summaries={visible} currentWeek={term.currentWeek} layout="list" />
    </MobileScreen>
  )
}
