import { cn } from '#/lib/cn'
import { Avatar } from './Avatar'
import type { Face } from '#/types/api'

type AvatarStackProps = {
  people: Array<Face>
  /** Faces shown before "+N". */
  max?: number
  size?: number
  /** Colour of the ring that separates overlapping faces: match the background. */
  ring?: string
  className?: string
}

export const AvatarStack = ({ people, max = 5, size = 30, ring = 'var(--color-paper)', className }: AvatarStackProps) => (
  <div className={cn('flex items-center', className)}>
    {people.slice(0, max).map((person, i) => (
      // Two classmates can share a name; the order never changes within a render.
      <Avatar key={i} name={person.name} src={person.avatar} size={size} ring={ring} className={i > 0 ? '-ml-1.5' : undefined} />
    ))}
    {people.length > max ? <span className="ml-1.5 text-[11px] font-semibold text-ink-2">+{people.length - max}</span> : null}
  </div>
)
