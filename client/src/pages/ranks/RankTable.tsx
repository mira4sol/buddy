import { ArrowDown, ArrowUp } from 'lucide-react'
import { person, rankRows } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { useStudyStore } from '#/store/useStudyStore'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { initials } from '#/lib/initials'

const columns = 'grid grid-cols-[38px_170px_minmax(0,1fr)_80px_78px_78px_48px] items-center px-5'

const Change = ({ change }: { change: number }) => {
  if (change > 0) {
    return (
      <span className="flex items-center gap-0.5 font-semibold">
        <ArrowUp size={12} strokeWidth={2.5} aria-label="up" /> {change}
      </span>
    )
  }
  if (change < 0) {
    return (
      <span className="flex items-center gap-0.5 font-semibold text-behind">
        <ArrowDown size={12} strokeWidth={2.5} aria-label="down" /> {Math.abs(change)}
      </span>
    )
  }
  return <span className="text-ink-3">–</span>
}

export const RankTable = () => {
  const xp = useStudyStore((s) => s.xp)
  const marked = useStudyStore((s) => s.marked)
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-left text-[12px]">
        <thead>
          <tr className={cn(columns, 'h-11 text-[11px] text-ink-2')}>
            <th className="font-medium">#</th>
            <th className="font-medium">Student</th>
            <th className="font-medium">Department</th>
            <th className="font-medium">Items done</th>
            <th className="font-medium">Streak</th>
            <th className="font-medium">XP</th>
            <th className="font-medium">Change</th>
          </tr>
        </thead>
        <tbody>
          {rankRows.map((row) => {
            const rowXp = row.you ? xp : row.xp
            const items = row.you && marked ? row.items + 1 : row.items
            return (
              <tr key={row.rank} className={cn(columns, 'h-[51px] border-t border-line', row.you && 'border-transparent bg-hl')}>
                <td className={cn(row.you ? 'font-semibold' : 'text-ink-2')}>{row.rank}</td>
                <th scope="row" className="flex items-center gap-2.5 font-semibold">
                  <Avatar
                    src={row.who ? person(row.who).avatar : undefined}
                    initials={initials(row.name)}
                    size={26}
                    ring={row.you ? 'var(--color-ink)' : undefined}
                    className="text-[10px]"
                  />
                  <span className="truncate">{row.name}</span>
                </th>
                <td className="truncate">{row.department}</td>
                <td>{items}</td>
                <td>{row.streak} days</td>
                <td className="font-semibold">{formatNumber(rowXp)}</td>
                <td>
                  <Change change={row.change} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
}
