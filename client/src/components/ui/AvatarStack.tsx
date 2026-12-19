import { cn } from '#/lib/cn'

type AvatarStackProps = {
  srcs: Array<string>
  size?: number
  /** Colour of the ring that separates overlapping faces: match the background. */
  ring?: string
  overlap?: number
  className?: string
}

export const AvatarStack = ({
  srcs,
  size = 30,
  ring = 'var(--color-paper)',
  overlap = 9,
  className,
}: AvatarStackProps) => (
  <div className={cn('flex items-center', className)}>
    {srcs.map((src, i) => (
      <img
        key={src}
        src={src}
        alt=""
        width={size}
        height={size}
        className="rounded-full bg-surface-2 object-cover"
        style={{
          width: size,
          height: size,
          marginLeft: i ? -overlap : 0,
          boxShadow: `0 0 0 2px ${ring}`,
          zIndex: srcs.length - i,
        }}
      />
    ))}
  </div>
)
