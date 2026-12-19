import { ArrowDown, ArrowUp } from 'lucide-react'
import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { plural } from '#/lib/labels'
import { useMe } from '#/hooks/me/useMe'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import type { BoardSort, RankRow } from '#/types/api'
import { boardValue } from './Podium'

const Change = ({ change }: { change: number }) => {
  if (change === 0) return <span className="text-ink-3">–</span>
  const up = change > 0
  const Icon = up ? ArrowUp : ArrowDown
  return (
    <span className={cn('inline-flex items-center gap-0.5 font-semibold', !up && 'text-behind')}>
      <Icon size={12} strokeWidth={2.5} aria-label={up ? 'up' : 'down'} /> {Math.abs(change)}
    </span>
  )
}

type BoardProps = { rows: Array<RankRow>; sort: BoardSort }

/** Desktop: everyone in the class, with the week they have read up to. */
export const RankTable = ({ rows, sort }: BoardProps) => {
  const me = useMe()
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="h-11 text-[11px] text-ink-2 [&>th]:font-medium">
            <th className="w-12 pl-5">#</th>
            <th>Student</th>
            <th>Study group</th>
            <th className={cn(sort === 'week' && 'text-ink')}>Week read</th>
            <th>Streak</th>
            <th className={cn(sort === 'xp' && 'text-ink')}>XP</th>
            {sort === 'xp' ? <th className="pr-5">Change</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const you = row.userId === me.id
            return (
              <tr key={row.userId} className={cn('h-[52px] border-t border-line', you && 'border-transparent bg-hl')}>
                <td className={cn('pl-5', you ? 'font-semibold' : 'text-ink-2')}>{row.rank}</td>
                <th scope="row" className="py-2 pr-3 font-semibold">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={row.name} src={row.avatar} size={28} ring={you ? 'var(--color-ink)' : undefined} />
                    {row.name}
                    {you ? <span className="font-normal">(you)</span> : null}
                  </span>
                </th>
                <td>{row.groupName ?? '–'}</td>
                <td className={cn(sort === 'week' && 'font-semibold')}>Week {row.readWeek}</td>
                <td>{plural(row.streak, 'day')}</td>
                <td className={cn(sort === 'xp' && 'font-semibold')}>{formatNumber(row.xp)}</td>
                {sort === 'xp' ? (
                  <td className="pr-5">
                    <Change change={row.change} />
                  </td>
                ) : null}
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}

/** Mobile: the same rows, one line each. */
export const RankList = ({ rows, sort }: BoardProps) => {
  const me = useMe()
  return (
    <Card className="overflow-hidden">
      <ol>
        {rows.map((row, i) => {
          const you = row.userId === me.id
          return (
            <li key={row.userId} className={cn('flex items-center gap-3 px-3.5 py-3', i > 0 && 'border-t border-line', you && 'bg-hl')}>
              <span className="w-6 text-[15px] font-semibold text-ink-2">{row.rank}</span>
              <Avatar name={row.name} src={row.avatar} size={38} ring={you ? 'var(--color-ink)' : undefined} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{you ? 'You' : row.name}</span>
                <span className="block text-[12px] text-ink-2">
                  {sort === 'xp' ? `Read up to week ${row.readWeek}` : `${formatNumber(row.xp)} XP`} · {row.groupName ?? 'No group'}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-[15px] font-semibold">{boardValue(row, sort)}</span>
                {sort === 'xp' && row.change !== 0 ? (
                  <span className="text-[12px]">
                    <Change change={row.change} />
                  </span>
                ) : null}
              </span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
