import { Link } from '@tanstack/react-router'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { ranksMeta, yourStars } from '#/lib/sample-data'
import { useStudyStore } from '#/store/useStudyStore'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import { Button } from '#/components/ui/Button'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { NeedsPushCard } from './NeedsPushCard'
import { RankTable } from './RankTable'
import { StarReadersList } from './StarReadersList'
import { StarsSummaryCard } from './StarsSummaryCard'
import { TeamBattleCard } from './TeamBattleCard'
import { Top3Card } from './Top3Card'
import { boardOptions } from './boardOptions'

const FilterButton = ({ label }: { label: string }) => (
  <Button variant="outline" shape="rounded" className="h-10 gap-2 px-3.5 text-[13px]">
    {label} <ChevronDown size={15} className="text-ink-2" />
  </Button>
)

export const RanksDesktop = () => {
  const board = useStudyStore((s) => s.board)
  const setBoard = useStudyStore((s) => s.setBoard)
  return (
    <DesktopPage>
      <DesktopHeader
        eyebrow={`All of Miva · ${ranksMeta.week}`}
        title="Ranks"
        actions={
          <>
            <SegmentedControl
              label="Board"
              options={boardOptions}
              value={board}
              onChange={setBoard}
              className="h-10 bg-surface-2"
              itemClassName="flex-none whitespace-nowrap px-3.5"
            />
            <FilterButton label="This week" />
            <FilterButton label="Students · All schools" />
            <ProfileAvatarLink />
          </>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        {board === 'lms' ? (
          <div className="flex flex-col gap-4">
            <Top3Card />
            <RankTable />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Eyebrow>Top readers this semester</Eyebrow>
            <StarReadersList />
            <p className="px-1 text-[12px] text-ink-2">
              Reader stars build up over the semester. The LMS board resets every week.
            </p>
          </div>
        )}
        <div className="flex flex-col gap-4">
          <Link to="/ranks/stars" aria-label={`Your reader stars: ${yourStars.title}`} className="group relative block">
            <StarsSummaryCard />
            <ChevronRight size={16} className="absolute bottom-5 right-5 text-hl opacity-0 transition group-hover:opacity-100" />
          </Link>
          <NeedsPushCard />
          <TeamBattleCard />
        </div>
      </div>
    </DesktopPage>
  )
}
