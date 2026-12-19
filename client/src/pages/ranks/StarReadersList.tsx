import { useSuspenseQuery } from '@tanstack/react-query'
import { cn } from '#/lib/cn'
import { ranksQueries } from '#/hooks/ranks/queries'
import { useMe } from '#/hooks/me/useMe'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { Stars } from '#/components/ui/Stars'

/** The class by reader stars, which build up over the semester. */
export const StarReadersList = () => {
  const me = useMe()
  const { data: readers } = useSuspenseQuery(ranksQueries.stars())
  return (
    <Card className="overflow-hidden">
      <ol>
        {readers.map((reader, i) => (
          <li
            key={reader.userId}
            className={cn('flex items-center gap-3 px-3.5 py-3', i > 0 && 'border-t border-line', reader.userId === me.id && 'bg-hl')}
          >
            <span className="w-5 text-[15px] font-semibold text-ink-2">{i + 1}</span>
            <Avatar name={reader.name} src={reader.avatar} size={38} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{reader.userId === me.id ? 'You' : reader.name}</span>
              <span className="block text-[12px] text-ink-2">
                {reader.title} · {reader.type}
              </span>
            </span>
            <Stars n={reader.level} size={13} />
          </li>
        ))}
      </ol>
    </Card>
  )
}
