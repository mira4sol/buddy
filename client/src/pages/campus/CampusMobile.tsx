import { Link } from '@tanstack/react-router'
import { ArrowRight, ChevronRight, Flame, Zap } from 'lucide-react'
import { avatars, img, team, upNext } from '#/lib/sample-data'
import { formatDay, percent } from '#/lib/date'
import { useNow } from '#/hooks/useNow'
import { useTerm } from '#/hooks/useTerm'
import { useStudyStore } from '#/store/useStudyStore'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { PageTitle } from '#/components/ui/PageTitle'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { MapLabel } from './MapLabel'
import { StatCard } from '#/components/ui/StatCard'
import { mobileSpots } from './campusMapSpots'
import { useCampusStats } from './useCampusStats'

export const CampusMobile = () => {
  const now = useNow()
  const coins = useStudyStore((s) => s.coins)
  const { weekXp, rank, itemsLeft, upNextPct } = useCampusStats()
  const { current: streak } = useTerm().streak
  return (
    <MobileScreen>
      <div className="flex items-end justify-between">
        <PageTitle eyebrow={formatDay(now)} title="Campus" />
        <div className="mb-1 flex items-center gap-2.5">
          <CoinBalance coins={coins} />
          <ProfileAvatarLink size={38} />
        </div>
      </div>

      <div className="relative h-[286px] overflow-hidden rounded-[28px] bg-white shadow-hero">
        <img src={img('campus.jpg')} alt="Campus map" className="size-full scale-[1.02] object-cover" />
        {mobileSpots.map((spot) => (
          <MapLabel key={spot.id} spot={spot} />
        ))}
        <Link
          to="/school"
          className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-ink py-2 pl-3.5 pr-2.5 text-[14px] font-semibold text-white"
        >
          Open map <ArrowRight size={16} />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Flame} value={`${streak} days`} caption="Streak. Read before midnight to keep it." />
        <StatCard icon={Zap} value={`+${weekXp} XP`} caption={`#${rank} at Miva this week, up 3 places`} />
      </div>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <Eyebrow>Your team</Eyebrow>
            <div className="text-[17px] font-semibold">{team.name}</div>
          </div>
          <Pill dot>
            {team.reading} of {team.size} reading
          </Pill>
        </div>
        <div className="flex items-center gap-3">
          <AvatarStack srcs={avatars(team.readers)} size={34} ring="#fff" />
          <span className="flex-1 text-[13px] text-ink-2">Amara, Chidi and 2 others are at {team.table}</span>
          <Link to="/library" className={buttonClass({ className: 'h-auto px-3.5 py-2 text-[15px]' })}>
            Join
          </Link>
        </div>
      </Card>

      <Link to="/school/ai" className="contents">
        <Card className="flex flex-col gap-2 p-4">
          <div className="flex justify-between">
            <Eyebrow>Up next on your LMS</Eyebrow>
            <ChevronRight size={18} className="text-ink-3" />
          </div>
          <div className="text-[17px] font-semibold">{upNext.course}</div>
          <div className="text-[15px] text-ink-2">
            Week {upNext.week} · {upNext.topic} · {itemsLeft} items left
          </div>
          <div className="flex items-center gap-2.5">
            <ProgressBar pct={upNextPct} label={`${upNext.course} this week`} />
            <span className="text-[12px] font-semibold text-ink-2">{percent(upNextPct)}</span>
          </div>
        </Card>
      </Link>
    </MobileScreen>
  )
}
