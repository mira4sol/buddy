import { cn } from '#/lib/cn'
import { initials } from '#/lib/initials'

type AvatarProps = {
  name: string
  /** Google profile photo; the person's initials are shown without one. */
  src?: string | null
  size?: number
  /** Ring colour drawn as a 2px outline (any CSS colour or var). */
  ring?: string
  className?: string
}

export const Avatar = ({ name, src, size = 40, ring, className }: AvatarProps) => {
  const style = { width: size, height: size, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }
  if (!src) {
    return (
      <span
        aria-hidden
        className={cn('flex shrink-0 items-center justify-center rounded-full bg-surface-2 font-semibold text-ink-2', className)}
        style={{ ...style, fontSize: Math.max(9, Math.round(size * 0.34)) }}
      >
        {/* Two letters don't fit the smallest circles. */}
        {size < 26 ? initials(name).slice(0, 1) : initials(name)}
      </span>
    )
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      // Google refuses some photo requests that carry a referrer.
      referrerPolicy="no-referrer"
      className={cn('shrink-0 rounded-full bg-surface-2 object-cover', className)}
      style={style}
    />
  )
}
