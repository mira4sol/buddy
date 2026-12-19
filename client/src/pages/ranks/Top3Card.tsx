import { person, ranksMeta, weeklyTop } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'

// Podium order is 2, 1, 3 so the winner stands in the middle.
const podium = [weeklyTop[1], weeklyTop[0], weeklyTop[2]]
const blockHeight: Record<number, number> = { 1: 82, 2: 60, 3: 45 }
const leader = weeklyTop[0]

export const Top3Card = () => (
  <Card className="flex justify-between gap-6 overflow-hidden rounded-[24px] pl-6 pr-6">
    <div className="flex max-w-[250px] flex-col py-5">
      <Eyebrow className="text-[10px]">This week’s top 3</Eyebrow>
      <h2 className="mt-1.5 text-[22px] font-semibold leading-7">
        {person(leader.who).name.split(' ')[0]} leads with {formatNumber(leader.xp)} XP
      </h2>
      <p className="mt-2 text-[12px] leading-4 text-ink-2">
        Ranked by LMS items marked done. The board resets on Monday at 00:00.
      </p>
      <span className="mt-auto pt-4 text-[11px] text-ink-2">{formatNumber(ranksMeta.studentsRanked)} students ranked</span>
    </div>
    <ol className="flex items-end gap-3 pt-4">
      {podium.map((leaderRow) => {
        const first = leaderRow.rank === 1
        return (
          <li key={leaderRow.rank} className="flex w-[124px] flex-col items-center">
            <Avatar
              src={person(leaderRow.who).avatar}
              size={first ? 74 : 58}
              ring={first ? 'var(--color-hl)' : 'var(--color-line)'}
            />
            <span className="mt-2.5 text-[13px] font-semibold">{person(leaderRow.who).name}</span>
            <span className="text-[11px] text-ink-2">{formatNumber(leaderRow.xp)} XP</span>
            <span
              className={cn(
                'mt-2 flex w-full items-center justify-center rounded-t-[14px] text-[22px] font-semibold text-ink/40',
                first ? 'bg-hl-soft' : 'bg-surface-2',
              )}
              style={{ height: blockHeight[leaderRow.rank] }}
            >
              {leaderRow.rank}
            </span>
          </li>
        )
      })}
    </ol>
  </Card>
)
