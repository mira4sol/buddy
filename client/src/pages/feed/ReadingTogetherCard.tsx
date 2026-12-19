import { Link } from '@tanstack/react-router'
import { avatars, readingTogether } from '#/lib/sample-data'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { LiveDot } from '#/components/ui/LiveDot'

export const ReadingTogetherCard = () => (
  <Card className="p-5">
    <h2 className="flex items-center gap-2 text-[15px] font-semibold">
      <LiveDot />
      Reading together now
    </h2>
    <ul className="mt-3 flex flex-col gap-3">
      {readingTogether.map((table) => (
        <li key={table.name} className="flex items-center gap-3">
          <AvatarStack srcs={avatars(table.readers)} size={24} ring="#fff" overlap={6} className="w-[64px]" />
          <span className="flex-1">
            <span className="block text-[12px] font-semibold leading-4">
              {table.name} · {table.seats}
            </span>
            <span className="block text-[11px] leading-4 text-ink-2">{table.course}</span>
          </span>
          <Link to="/library" className={buttonClass({ size: 'xs', className: 'px-3.5' })}>
            Join
          </Link>
        </li>
      ))}
    </ul>
  </Card>
)
