import { cn } from '#/lib/cn'
import type React from 'react'

type CardProps = React.ComponentProps<'div'>

export const Card = ({ className, ...rest }: CardProps) => (
  <div
    className={cn('rounded-[22px] bg-surface shadow-card', className)}
    {...rest}
  />
)
