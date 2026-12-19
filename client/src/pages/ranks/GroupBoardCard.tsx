import { useSuspenseQuery } from '@tanstack/react-query'
import { formatNumber } from '#/lib/date'
import { plural } from '#/lib/labels'
import { ranksQueries } from '#/hooks/ranks/queries'
import { useMe } from '#/hooks/me/useMe'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Tag } from '#/components/ui/Tag'

/** Study groups by the XP their members earned this week. */
export const GroupBoardCard = () => {
  const { data: groups } = useSuspenseQuery(ranksQueries.groups())
  const mine = useMe().class?.group?.id
  const top = Math.max(1, ...groups.map((g) => g.xp))
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-semibold">Team vs team</h2>
        <span className="text-[11px] text-ink-2">This week · resets Monday</span>
      </div>
      {groups.length === 0 ? <p className="mt-3 text-[13px] text-ink-2">No one has joined a study group yet.</p> : null}
      <ul className="mt-3 flex flex-col gap-3">
        {groups.map((g) => (
          <li key={g.id} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span className="flex items-center gap-1.5">
                {g.name}
                {g.id === mine ? <Tag tone="ink">Yours</Tag> : null}
                <span className="font-normal text-ink-3">{plural(g.members.length, 'member')}</span>
              </span>
              <span>{formatNumber(g.xp)} XP</span>
            </div>
            <ProgressBar
              pct={g.xp / top}
              height={7}
              fillClassName={g.id === mine ? 'bg-hl ring-1 ring-inset ring-ink' : 'bg-ink'}
              label={g.name}
            />
          </li>
        ))}
      </ul>
    </Card>
  )
}
