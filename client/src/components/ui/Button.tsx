import { cn } from '#/lib/cn'
import type React from 'react'

const variants = {
  ink: 'bg-ink text-white',
  lime: 'bg-hl text-ink',
  outline: 'bg-surface text-ink border border-line',
  soft: 'bg-surface-2 text-ink',
  behind: 'bg-behind-soft text-behind',
  glass: 'bg-white/[.12] text-white',
  night: 'bg-night-2 text-white border border-white/10',
} satisfies Record<string, string>

const sizes = {
  xs: 'h-7 px-2.5 text-[12px]',
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-[14px]',
  lg: 'h-11 px-5 text-[14px]',
  block: 'h-[54px] w-full text-[17px]',
} satisfies Record<string, string>

export type ButtonVariant = keyof typeof variants
export type ButtonSize = keyof typeof sizes

type ButtonStyleOptions = {
  variant?: ButtonVariant
  size?: ButtonSize
  shape?: 'pill' | 'rounded'
  className?: string
}

/** Class list for anything that should look like a button (links included). */
export const buttonClass = ({
  variant = 'ink',
  size = 'md',
  shape = 'pill',
  className,
}: ButtonStyleOptions = {}) =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition active:scale-[.98]',
    shape === 'pill' ? 'rounded-full' : 'rounded-xl',
    variants[variant],
    sizes[size],
    className,
  )

type ButtonProps = React.ComponentProps<'button'> &
  Omit<ButtonStyleOptions, 'className'>

export const Button = ({
  variant,
  size,
  shape,
  className,
  type = 'button',
  ...rest
}: ButtonProps) => (
  <button
    type={type}
    className={buttonClass({ variant, size, shape, className })}
    {...rest}
  />
)
