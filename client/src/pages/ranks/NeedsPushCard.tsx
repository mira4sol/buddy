import { behind } from '#/lib/sample-data'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { LiveDot } from '#/components/ui/LiveDot'
import { initials } from '#/lib/initials'
import { useNudge } from './useNudge'

export const NeedsPushCard = () => {
  const { nudged, send } = useNudge()
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-semibold">
          <LiveDot tone="behind" className="size-2 ring-0" />
          Needs a push
        </h2>
        <span className="text-[11px] text-ink-2">From your department</span>
      </div>
      <ul className="mt-3 flex flex-col gap-3">
        {behind.map((student) => {
          const sent = nudged[student.rank] === true
          return (
            <li key={student.rank} className="flex items-center gap-3">
              <Avatar initials={initials(student.name)} size={32} />
              <span className="flex-1">
                <span className="block text-[13px] font-semibold leading-4">{student.name}</span>
                <span className="block text-[11px] leading-4 text-behind">{student.sub}</span>
              </span>
              <Button variant={sent ? 'soft' : 'behind'} size="xs" className={sent ? 'text-ink-2' : undefined} onClick={() => send(student)}>
                {sent ? 'Sent' : student.action}
              </Button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
