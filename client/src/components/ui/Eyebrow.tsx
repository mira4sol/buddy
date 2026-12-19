import { cn } from '#/lib/cn'
import type React from 'react'

type EyebrowProps = { children: React.ReactNode; className?: string }

/** Small uppercase section label: "YOUR TEAM", "UP NEXT ON YOUR LMS". */
export const Eyebrow = ({ children, className }: EyebrowProps) => (
  <div
    className={cn(
      'text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-2',
      className,
    )}
  >
    {children}
  </div>
)
