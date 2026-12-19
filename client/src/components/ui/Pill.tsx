import { cn } from '#/lib/cn'
import type React from 'react'

type PillProps = {
  children: React.ReactNode
  /** Small ink dot before the label (live / status). */
  dot?: boolean
  className?: string
}

/** Lime highlighter pill: "4 of 7 reading", "+20 XP", "Night Owl". */
export const Pill = ({ children, dot = false, className }: PillProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-hl px-2.5 py-1 text-[12px] font-semibold text-ink',
      className,
    )}
  >
    {dot && <span className="size-1.5 rounded-full bg-ink" />}
    {children}
  </span>
)
