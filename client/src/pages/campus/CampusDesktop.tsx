import { Link } from '@tanstack/react-router'
import { ArrowRight, Bell, Building2, ChevronRight, Flame, Search, Zap } from 'lucide-react'
import { campus, avatars, img, me, schools, team, upNext } from '#/lib/sample-data'
import { formatDay, formatTime, greeting, percent } from '#/lib/date'
import { cn } from '#/lib/cn'
import { useNow } from '#/hooks/useNow'
import { useStudyStore } from '#/store/useStudyStore'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { IconButton } from '#/components/ui/IconButton'
import { LiveDot } from '#/components/ui/LiveDot'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Tag } from '#/components/ui/Tag'
import { MapLabel } from './MapLabel'
import { StatCard } from './StatCard'
import { desktopSpots } from './campusMapSpots'
import { useCampusStats } from './useCampusStats'

const HeaderActions = () => {
  const coins = useStudyStore((s) => s.coins)
  return (
    <>
      <label className="flex h-10 w-[323px] items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-ink-2">
        <Search size={16} aria-hidden />
        <span className="sr-only">Search</span>
        <input
          type="search"
          placeholder="Search courses, people, notes"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-2"
        />
      </label>
      <CoinBalance coins={coins} className="h-10 border border-line pl-3 pr-3.5 text-[14px] shadow-none" />
      <IconButton label="Notifications" size={40} className="border border-line">
        <Bell size={17} />
      </IconButton>
      <ProfileAvatarLink />
    </>
  )
}

const CampusMapCard = () => (
  <div className="relative h-[470px] overflow-hidden rounded-[24px] bg-white shadow-hero">
    <img src={img('campus.jpg')} alt="Campus map" className="size-full scale-[1.02] object-cover" />
    <span className="absolute left-5 top-5 flex items-center gap-1.5 rounded-full bg-ink py-1.5 pl-2.5 pr-3 text-[12px] font-semibold text-white">
      <LiveDot tone="plain" />
      {campus.onCampus} on campus now
    </span>
    {desktopSpots.map((spot) => (
      <MapLabel key={spot.id} spot={spot} className="text-[13px]" />
    ))}
    <Link to="/school" className={buttonClass({ size: 'lg', className: 'absolute bottom-5 right-5 gap-2' })}>
      Walk to School of Computing
      <ArrowRight size={16} className="text-hl" />
    </Link>
  </div>
)

const SideCards = () => {
  const { weekXp, rank, itemsLeft, upNextPct } = useCampusStats()
  return (
    <div className="grid gap-4 xl:h-[470px] xl:grid-rows-3">
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          icon={Flame}
          value={`${me.streakDays} days`}
          caption="Streak. Read before midnight to keep it."
          className="gap-1.5 p-5"
          captionClassName="text-[12px] leading-4"
        />
        <StatCard
          icon={Zap}
          value={`+${weekXp} XP`}
          caption={`#${rank} at Miva this week, up 3 places`}
          className="gap-1.5 p-5"
          captionClassName="text-[12px] leading-4"
        />
      </div>
      <Card className="flex flex-col justify-between gap-2 p-5">
        <div className="flex items-center justify-between">
          <Eyebrow>Your team</Eyebrow>
          <Pill dot>
            {team.reading} of {team.size} reading
          </Pill>
        </div>
        <div className="text-[17px] font-semibold">{team.name}</div>
        <div className="flex items-center gap-3">
          <AvatarStack srcs={avatars(team.readers)} size={28} ring="#fff" overlap={7} />
          <span className="flex-1 text-[12px] leading-4 text-ink-2">
            Amara, Chidi and 2 others are at {team.table}
          </span>
          <Link to="/library" className={buttonClass({ size: 'md', className: 'text-[14px]' })}>
            Join
          </Link>
        </div>
      </Card>
      <Card className="flex flex-col justify-between gap-2 p-5">
        <Link to="/school/ai" className="flex items-center justify-between">
          <Eyebrow>Up next on your LMS</Eyebrow>
          <ChevronRight size={16} className="text-ink-3" />
        </Link>
        <div>
          <div className="text-[17px] font-semibold">{upNext.course}</div>
          <div className="text-[12px] text-ink-2">
            Week {upNext.week} · {upNext.topic} · {itemsLeft} items left
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar pct={upNextPct} label={`${upNext.course} this week`} />
          <span className="text-[12px] font-semibold text-ink-2">{percent(upNextPct)}</span>
        </div>
      </Card>
    </div>
  )
}

const SchoolsNow = () => (
  <section className="flex flex-col gap-3.5">
    <div className="flex items-baseline justify-between">
      <h2 className="text-[20px] font-semibold">
        On campus now <span className="ml-1.5 text-[12px] font-normal text-ink-2">Live count by school</span>
      </h2>
      <Link to="/school" className="flex items-center gap-1 text-[12px] font-semibold">
        All departments <ArrowRight size={13} />
      </Link>
    </div>
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {schools.map((school, i) => (
        <Link
          key={school.id}
          to="/school"
          className={cn(
            'flex min-h-[155px] flex-col rounded-[22px] p-4 shadow-card',
            school.yours ? 'bg-hl-soft' : 'bg-surface',
            i === 4 && 'col-span-2 xl:col-span-4',
          )}
        >
          <div className="flex items-center justify-between">
            <span
              className={cn(
                'flex size-[30px] items-center justify-center rounded-lg',
                school.yours ? 'bg-ink text-hl' : 'bg-surface-2',
              )}
            >
              {school.yours ? <Building2 size={16} /> : null}
            </span>
            {school.yours ? <Tag tone="ink">Yours</Tag> : null}
          </div>
          <div className="mt-3 text-[15px] font-semibold leading-[18px]">{school.name}</div>
          <div className="mt-auto flex items-center gap-1.5 pt-3 text-[12px] text-ink-2">
            <LiveDot tone="muted" />
            {school.here} here now
          </div>
          <div className="mt-2 flex items-center gap-3">
            <ProgressBar pct={school.pct} trackClassName={school.yours ? 'bg-white' : undefined} label={school.name} />
            <span className="text-[12px] font-semibold text-ink-2">{percent(school.pct)}</span>
          </div>
        </Link>
      ))}
    </div>
  </section>
)

export const CampusDesktop = () => {
  const now = useNow()
  return (
    <DesktopPage>
      <DesktopHeader
        eyebrow={`${formatDay(now)} · ${formatTime(now)}`}
        title={`${greeting(now)}, ${me.firstName}`}
        actions={<HeaderActions />}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <CampusMapCard />
        <SideCards />
      </div>
      <SchoolsNow />
    </DesktopPage>
  )
}
