import { formatDay, formatShortDay } from '#/lib/date'
import { useNow } from '#/hooks/useNow'
import { useMyStats } from '#/hooks/me/useMe'
import { useTerm } from '#/hooks/study/useTerm'
import { NotificationsButton } from '#/components/layout/NotificationsButton'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { PageTitle } from '#/components/ui/PageTitle'
import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { RankLine } from './RankLine'
import { StreakChip } from './StreakChip'
import { ThisWeekCard } from './ThisWeekCard'
import { WeekStrip } from './WeekStrip'

export const HomeMobile = () => {
  const now = useNow()
  const { coins } = useMyStats()
  const term = useTerm()
  return (
    <MobileScreen>
      <div className="flex items-end justify-between gap-2">
        <PageTitle eyebrow={formatDay(now)} title="Home" />
        <div className="mb-1 flex items-center gap-2">
          <StreakChip days={term.streak.current} best={term.streak.best} />
          <CoinBalance coins={coins} />
          <NotificationsButton className="border-0 shadow-card" />
        </div>
      </div>
      <ThisWeekCard term={term} />
      <WeekStrip term={term} />
      <RankLine />
      <Link to="/courses" className="flex items-center justify-between rounded-[22px] bg-surface p-4 shadow-card">
        <span>
          <span className="block text-[15px] font-semibold">All {term.summaries.length} courses</span>
          <span className="block text-[12px] text-ink-2">
            {term.totalUnits} units ·{' '}
            {term.currentWeek === 0
              ? `Starts ${formatShortDay(term.startsOn)}`
              : `${term.summaries.filter((s) => s.status === 'behind').length} behind`}
          </span>
        </span>
        <ChevronRight size={18} className="text-ink-3" />
      </Link>
    </MobileScreen>
  )
}
