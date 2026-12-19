import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { firstName } from '#/lib/labels'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import type { BoardSort, RankRow } from '#/types/api'

const blockHeight = [72, 52, 38]

/** The number a board ranks by: "450 XP" or "Week 4". */
export const boardValue = (row: RankRow, sort: BoardSort) =>
  sort === 'week' ? `Week ${row.readWeek}` : `${formatNumber(row.xp)} XP`

/** The first three, with the winner in the middle. */
export const Podium = ({ rows, sort }: { rows: Array<RankRow>; sort: BoardSort }) => {
  const [first, second, third] = rows as Array<RankRow | undefined>
  return (
    <Card className="rounded-[26px] px-4 pt-5">
      <ol className="mx-auto flex max-w-[520px] items-end gap-2.5">
        {[second, first, third].map((row) =>
          row ? (
            <li key={row.userId} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div className="relative">
                <Avatar
                  name={row.name}
                  src={row.avatar}
                  size={row.rank === 1 ? 74 : 58}
                  ring={row.rank === 1 ? 'var(--color-hl)' : 'var(--color-line)'}
                />
                <span className="absolute -bottom-2 left-1/2 flex size-[22px] -translate-x-1/2 items-center justify-center rounded-full bg-ink text-[11px] font-bold text-white ring-2 ring-white">
                  {row.rank}
                </span>
              </div>
              <span className="mt-2 max-w-full truncate text-[13px] font-semibold">{firstName(row.name)}</span>
              <span className="text-[12px] text-ink-2">{boardValue(row, sort)}</span>
              <div
                className={cn('w-full rounded-t-[14px]', row.rank === 1 ? 'bg-hl' : 'bg-surface-2')}
                style={{ height: blockHeight[row.rank - 1] }}
              />
            </li>
          ) : (
            <li key="empty" aria-hidden className="flex-1" />
          ),
        )}
      </ol>
    </Card>
  )
}
