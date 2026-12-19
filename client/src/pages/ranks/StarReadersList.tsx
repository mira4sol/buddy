import { person, starReaders } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { Stars } from '#/components/ui/Stars'

type StarReadersListProps = { className?: string }

/** "Top readers this semester" ranked by reader stars. */
export const StarReadersList = ({ className }: StarReadersListProps) => (
  <Card className={cn('overflow-hidden', className)}>
    <ol>
      {starReaders.map((reader, i) => (
        <li
          key={reader.who}
          className={cn(
            'flex items-center gap-3 px-3.5 py-3',
            i > 0 && 'border-t border-line',
            reader.who === 'you' && 'bg-hl',
          )}
        >
          <span className="w-5 text-[15px] font-semibold text-ink-2">{i + 1}</span>
          <Avatar src={person(reader.who).avatar} size={38} />
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">{person(reader.who).name}</span>
            <span className="block text-[12px] text-ink-2">
              {reader.title} · {reader.type}
            </span>
          </span>
          <Stars n={reader.stars} size={13} />
        </li>
      ))}
    </ol>
  </Card>
)
