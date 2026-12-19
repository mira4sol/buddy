import { cn } from '#/lib/cn'
import type React from 'react'

const tones = {
  ink: 'bg-ink text-white',
  muted: 'bg-surface-2 text-ink-2',
  soft: 'bg-surface-2 text-ink',
} satisfies Record<string, string>

type TagProps = {
  children: React.ReactNode
  tone?: keyof typeof tones
  className?: string
}

/** Small neutral label: "Yours", "5 new", "Voice clip". */
export const Tag = ({ children, tone = 'muted', className }: TagProps) => (
  <span
    className={cn(
      'inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold',
      tones[tone],
      className,
    )}
  >
    {children}
  </span>
)
