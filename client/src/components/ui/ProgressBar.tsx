import { cn } from '#/lib/cn'

type ProgressBarProps = {
  /** 0..1 */
  pct: number
  height?: number
  trackClassName?: string
  fillClassName?: string
  className?: string
  label?: string
}

export const ProgressBar = ({
  pct,
  height = 6,
  trackClassName = 'bg-surface-2',
  fillClassName = 'bg-ink',
  className,
  label,
}: ProgressBarProps) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(pct * 100)}
    className={cn('w-full overflow-hidden rounded-full', trackClassName, className)}
    style={{ height }}
  >
    <div
      className={cn('h-full rounded-full transition-all duration-500', fillClassName)}
      style={{ width: `${Math.max(4, pct * 100)}%` }}
    />
  </div>
)
