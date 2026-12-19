import { cn } from '#/lib/cn'

type AvatarProps = {
  /** Image url; when missing, `initials` are shown on a neutral circle. */
  src?: string
  initials?: string
  size?: number
  /** Ring colour drawn as a 2px outline (any CSS colour or var). */
  ring?: string
  className?: string
}

export const Avatar = ({
  src,
  initials,
  size = 40,
  ring,
  className,
}: AvatarProps) => {
  const style = {
    width: size,
    height: size,
    boxShadow: ring ? `0 0 0 2px ${ring}` : undefined,
  }
  if (!src) {
    return (
      <span
        aria-hidden
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-ink-2',
          className,
        )}
        style={style}
      >
        {initials}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 rounded-full bg-surface-2 object-cover', className)}
      style={style}
    />
  )
}
