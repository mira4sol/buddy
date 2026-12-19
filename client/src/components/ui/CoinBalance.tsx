import { cn } from '#/lib/cn'
import { formatNumber } from '#/lib/date'
import { Coin } from './Coin'

type CoinBalanceProps = { coins: number; className?: string }

export const CoinBalance = ({ coins, className }: CoinBalanceProps) => (
  <span
    className={cn(
      'flex items-center gap-1.5 rounded-full bg-surface py-1.5 pl-2 pr-3 text-[15px] font-semibold shadow-sm',
      className,
    )}
  >
    <Coin />
    {formatNumber(coins)}
    <span className="sr-only">coins</span>
  </span>
)
