import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { addDays, dayOfMonth, formatShortDay, weekdayIndex } from '#/lib/date'
import { cn } from '#/lib/cn'
import { BottomSheet } from '#/components/ui/BottomSheet'
import { Card } from '#/components/ui/Card'
import type { useTerm } from '#/hooks/useTerm'
import { StudyCalendar } from './StudyCalendar'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

type WeekStripProps = { term: ReturnType<typeof useTerm>; className?: string }

/** Mobile: this week's seven days with study days filled. Tap for the month. */
export const WeekStrip = ({ term: t, className }: WeekStripProps) => {
  const [open, setOpen] = useState(false)
  const monday = addDays(t.today, -weekdayIndex(t.today))
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  return (
    <>
      <Card className={cn('p-4', className)}>
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-semibold">
            Week {t.currentWeek}
            <span className="font-normal text-ink-2">
              {' '}
              · {formatShortDay(days[0])} – {formatShortDay(days[6])}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="-mr-2 flex h-9 items-center gap-1.5 rounded-full px-2 text-[13px] font-semibold"
          >
            <CalendarDays size={15} /> Month
          </button>
        </div>
        <ol className="mt-3 grid grid-cols-7 gap-1 text-center">
          {days.map((day, i) => {
            const studied = t.activeDays.has(day)
            const isToday = day === t.today
            return (
              <li key={day} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold text-ink-3">{WEEKDAYS[i]}</span>
                <span
                  aria-label={`${day}${studied ? ', studied' : ''}${isToday ? ', today' : ''}`}
                  className={cn(
                    'flex size-9 items-center justify-center rounded-full text-[13px] font-semibold',
                    studied ? 'bg-ink text-white' : 'bg-surface-2 text-ink-3',
                    isToday && (studied ? 'ring-[3px] ring-hl' : 'bg-hl text-ink'),
                  )}
                >
                  {dayOfMonth(day)}
                </span>
              </li>
            )
          })}
        </ol>
      </Card>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Study calendar">
        <StudyCalendar
          today={t.today}
          currentWeek={t.currentWeek}
          activeDays={t.activeDays}
          streak={t.streak}
          className="shadow-none"
        />
      </BottomSheet>
    </>
  )
}
