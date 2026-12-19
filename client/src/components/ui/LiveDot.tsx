import { cn } from '#/lib/cn'

const tones = {
  hl: 'bg-hl ring-[1.4px] ring-ink',
  ink: 'bg-ink',
  behind: 'bg-behind ring-[1.4px] ring-ink',
  muted: 'bg-ink-2',
  plain: 'bg-hl',
} satisfies Record<string, string>

type LiveDotProps = { tone?: keyof typeof tones; className?: string }

export const LiveDot = ({ tone = 'hl', className }: LiveDotProps) => (
  <span
    aria-hidden
    className={cn('inline-block size-[7px] shrink-0 rounded-full', tones[tone], className)}
  />
)
