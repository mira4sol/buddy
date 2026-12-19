import { ChevronLeft, ChevronRight, Flame } from 'lucide-react'
import { useState } from 'react'
import { term } from '#/lib/sample-courses'
import { addDays, dayOfMonth, formatMonth, termWeek, weekdayIndex } from '#/lib/date'
import { cn } from '#/lib/cn'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

type StudyCalendarProps = {
  today: string
  currentWeek: number
  activeDays: ReadonlySet<string>
  streak: { current: number; best: number }
  className?: string
}

/** First day key of the month `offset` months from the month of `today`. */
const monthStart = (today: string, offset: number) => {
  const [y, m] = today.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1 + offset, 1))
  return date.toISOString().slice(0, 10)
}

/** Month grid with teaching-week labels, study days in lime and today ringed. */
export const StudyCalendar = ({ today, currentWeek, activeDays, streak, className }: StudyCalendarProps) => {
  const [offset, setOffset] = useState(0)
  const first = monthStart(today, offset)
  const month = first.slice(0, 7)
  const gridStart = addDays(first, -weekdayIndex(first))
  const rows = Array.from({ length: 6 }, (_row, r) =>
    Array.from({ length: 7 }, (_col, c) => addDays(gridStart, r * 7 + c)),
  ).filter((row) => row.some((day) => day.startsWith(month)))

  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[17px] font-semibold">{formatMonth(first)}</h2>
          <div className="text-[11px] text-ink-2">Your study days and teaching weeks</div>
        </div>
        <div className="flex items-center gap-1">
          <IconButton label="Previous month" size={32} className="bg-paper" onClick={() => setOffset((o) => o - 1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <IconButton label="Next month" size={32} className="bg-paper" onClick={() => setOffset((o) => o + 1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      </div>

      <table className="mt-4 w-full border-separate border-spacing-y-1 text-center">
        <thead>
          <tr className="text-[10px] font-semibold uppercase tracking-[.06em] text-ink-3">
            <th className="w-9 text-left font-semibold">Wk</th>
            {WEEKDAYS.map((d, i) => (
              // Weekday initials repeat (T, S), so the column index is the key.
              <th key={i} className="font-semibold">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const week = termWeek(term.startDay, row[0])
            const inTerm = week >= 1 && week <= term.weeks
            const isCurrent = inTerm && week === currentWeek
            return (
              <tr key={row[0]} className={cn(isCurrent && '[&>td]:bg-hl-soft')}>
                <td className="rounded-l-xl text-left text-[11px] font-semibold text-ink-3">
                  {inTerm ? <span className={cn(isCurrent && 'text-ink')}>W{week}</span> : null}
                </td>
                {row.map((day, i) => {
                  const inMonth = day.startsWith(month)
                  const studied = activeDays.has(day)
                  const isToday = day === today
                  return (
                    <td key={day} className={cn('py-0.5', i === 6 && 'rounded-r-xl')}>
                      <span
                        aria-label={`${day}${studied ? ', studied' : ''}${isToday ? ', today' : ''}`}
                        className={cn(
                          'mx-auto flex size-8 items-center justify-center rounded-full text-[12px] font-medium',
                          !inMonth && 'text-ink-3/50',
                          studied && inMonth && 'bg-ink font-semibold text-white',
                          isToday && (studied ? 'ring-[3px] ring-hl' : 'bg-hl font-semibold text-ink'),
                          day > today && inMonth && 'text-ink-3',
                        )}
                      >
                        {dayOfMonth(day)}
                      </span>
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>

      <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
        <span className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-surface-2">
            <Flame size={15} fill="var(--color-hl)" />
          </span>
          {streak.current}-day streak
          <span className="font-normal text-ink-2">· best {streak.best}</span>
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-ink-2">
          <span className="size-2.5 rounded-full bg-ink" /> Studied
        </span>
      </div>
    </Card>
  )
}
