import { useSuspenseQuery } from '@tanstack/react-query'
import { formatDaysAgo } from '#/lib/date'
import { ranksQueries } from '#/hooks/ranks/queries'
import { useAction } from '#/hooks/useAction'
import { useToday } from '#/hooks/useToday'
import { nudge } from '#/services/ranks.service'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { LiveDot } from '#/components/ui/LiveDot'
import type { QuietClassmate } from '#/types/api'

const SHOWN = 5

/** Classmates who haven't read for five days or more, with a nudge each per day. */
export const NeedsPushCard = () => {
  const today = useToday()
  const { data: quiet } = useSuspenseQuery(ranksQueries.quiet())
  const send = useAction(
    (person: QuietClassmate) => nudge(person.userId),
    (_result, person) => ({ title: `Nudge sent to ${person.name}`, sub: 'They’ll see it the next time they open Buddy' }),
  )
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <LiveDot tone="behind" className="size-2 ring-0" />
          Needs a push
        </h2>
        <span className="text-[11px] text-ink-2">No reading for 5+ days</span>
      </div>
      {quiet.length === 0 ? (
        <p className="mt-3 text-[13px] text-ink-2">Everyone in your class has been reading. Nice.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {quiet.slice(0, SHOWN).map((person) => (
            <li key={person.userId} className="flex items-center gap-3">
              <Avatar name={person.name} src={person.avatar} size={34} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold leading-4">{person.name}</span>
                <span className="block text-[11px] leading-4 text-behind">
                  {person.lastTickDay ? `Last read ${formatDaysAgo(person.lastTickDay, today)}` : 'Hasn’t started yet'}
                </span>
              </span>
              <Button
                variant={person.nudgedToday ? 'soft' : 'behind'}
                size="sm"
                disabled={person.nudgedToday || send.isPending}
                onClick={() => send.mutate(person)}
              >
                {person.nudgedToday ? 'Sent' : 'Nudge'}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {quiet.length > SHOWN ? <p className="mt-3 text-[11px] text-ink-2">and {quiet.length - SHOWN} more</p> : null}
    </Card>
  )
}
