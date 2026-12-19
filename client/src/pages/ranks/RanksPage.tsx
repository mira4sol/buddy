import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Suspense, useState } from 'react'
import { cn } from '#/lib/cn'
import { ranksQueries } from '#/hooks/ranks/queries'
import { useMyClass } from '#/hooks/me/useMe'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import { PageTitle } from '#/components/ui/PageTitle'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Skeleton } from '#/components/ui/Skeleton'
import { GroupBoardCard } from './GroupBoardCard'
import { NeedsPushCard } from './NeedsPushCard'
import { Podium } from './Podium'
import { RankList, RankTable } from './RankTable'
import { StarReadersList } from './StarReadersList'
import { StarsSummaryCard } from './StarsSummaryCard'
import type { BoardPeriod, BoardSort } from '#/types/api'

type BoardTab = BoardSort | 'stars'

const tabs = [
  { value: 'xp', label: 'XP' },
  { value: 'week', label: 'Week read' },
  { value: 'stars', label: 'Reader stars' },
] as const satisfies ReadonlyArray<{ value: BoardTab; label: string }>

const periods = [
  { value: 'week', label: 'This week' },
  { value: 'all', label: 'All time' },
] as const satisfies ReadonlyArray<{ value: BoardPeriod; label: string }>

const about: Record<BoardTab, string> = {
  xp: 'XP comes from finishing weeks, assessments and opening Buddy each day.',
  week: 'The week someone has read up to in every course. Week 2 everywhere plus week 4 of one course is still week 2.',
  stars: 'Reader stars build up over the semester from progress, study days and streaks.',
}

const Board = ({ sort, period }: { sort: BoardSort; period: BoardPeriod }) => {
  const isDesktop = useIsDesktop()
  const { data, isPlaceholderData } = useQuery({ ...ranksQueries.board(sort, period), placeholderData: keepPreviousData })
  if (!data) return <Skeleton className="h-96" />
  const Rows = isDesktop ? RankTable : RankList
  return (
    <div className={cn('flex flex-col gap-4 transition-opacity', isPlaceholderData && 'opacity-50')}>
      <Podium rows={data} sort={sort} />
      <Rows rows={data} sort={sort} />
    </div>
  )
}

export const RanksPage = () => {
  const isDesktop = useIsDesktop()
  const klass = useMyClass()
  const [tab, setTab] = useState<BoardTab>('xp')
  const [period, setPeriod] = useState<BoardPeriod>('week')
  const eyebrow = `${klass.department} · ${klass.term.level}L`

  const tabControl = <SegmentedControl label="Board" options={tabs} value={tab} onChange={setTab} itemClassName="whitespace-nowrap px-3.5" />
  // The week read has no period; only XP resets each Monday.
  const periodControl =
    tab === 'xp' ? (
      <SegmentedControl label="Period" options={periods} value={period} onChange={setPeriod} itemClassName="whitespace-nowrap px-3.5" />
    ) : null
  const board = (
    <>
      <p className="px-1 text-[12px] leading-[18px] text-ink-2">{about[tab]}</p>
      {tab === 'stars' ? (
        <Suspense fallback={<Skeleton className="h-96" />}>
          <StarReadersList />
        </Suspense>
      ) : (
        <Board sort={tab} period={tab === 'week' ? 'all' : period} />
      )}
    </>
  )
  const side = (
    <>
      <StarsSummaryCard />
      <NeedsPushCard />
      <GroupBoardCard />
    </>
  )

  if (isDesktop) {
    return (
      <DesktopPage>
        <DesktopHeader
          eyebrow={eyebrow}
          title="Ranks"
          actions={
            <>
              {periodControl}
              {tabControl}
              <ProfileAvatarLink />
            </>
          }
        />
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-3">{board}</div>
          <div className="flex flex-col gap-4">{side}</div>
        </div>
      </DesktopPage>
    )
  }
  return (
    <MobileScreen>
      <PageTitle eyebrow={eyebrow} title="Ranks" />
      {tabControl}
      {periodControl}
      {board}
      {side}
    </MobileScreen>
  )
}
