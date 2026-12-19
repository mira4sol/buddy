import { cn } from '#/lib/cn'
import type React from 'react'

type IconButtonProps = React.ComponentProps<'button'> & {
  /** Accessible name: icon buttons have no visible text. */
  label: string
  size?: number
}

export const IconButton = ({
  label,
  size = 38,
  className,
  type = 'button',
  style,
  ...rest
}: IconButtonProps) => (
  <button
    type={type}
    aria-label={label}
    className={cn(
      'flex shrink-0 items-center justify-center rounded-full bg-surface',
      className,
    )}
    style={{ width: size, height: size, ...style }}
    {...rest}
  />
)
