import { formatDay } from '#/lib/date'
import { useNow } from '#/hooks/useNow'
import { useTerm } from '#/hooks/useTerm'
import { useStudyStore } from '#/store/useStudyStore'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { PageTitle } from '#/components/ui/PageTitle'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { courses, totalUnits } from '#/lib/sample-courses'
import { RankLine } from './RankLine'
import { StreakChip } from './StreakChip'
import { ThisWeekCard } from './ThisWeekCard'
import { WeekStrip } from './WeekStrip'

export const HomeMobile = () => {
  const now = useNow()
  const coins = useStudyStore((s) => s.coins)
  const term = useTerm()
  return (
    <MobileScreen>
      <div className="flex items-end justify-between gap-2">
        <PageTitle eyebrow={formatDay(now)} title="Home" />
        <div className="mb-1 flex items-center gap-2">
          <StreakChip days={term.streak.current} best={term.streak.best} />
          <CoinBalance coins={coins} />
        </div>
      </div>
      <ThisWeekCard term={term} />
      <WeekStrip term={term} />
      <RankLine />
      <Link to="/courses" className="flex items-center justify-between rounded-[22px] bg-surface p-4 shadow-card">
        <span>
          <span className="block text-[15px] font-semibold">All {courses.length} courses</span>
          <span className="block text-[12px] text-ink-2">
            {totalUnits} units · {term.summaries.filter((s) => s.status === 'behind').length} behind
          </span>
        </span>
        <ChevronRight size={18} className="text-ink-3" />
      </Link>
    </MobileScreen>
  )
}
