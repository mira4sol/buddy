import { cn } from '#/lib/cn'

type CoinProps = { className?: string }

/** The lime coin glyph used next to coin balances. */
export const Coin = ({ className }: CoinProps) => (
  <span
    aria-hidden
    className={cn('block size-4 shrink-0 rounded-full bg-hl ring-1 ring-ink/70', className)}
  />
)
