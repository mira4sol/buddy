import { cn } from '#/lib/cn'

/** A grey block that pulses where content is about to appear. */
export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn('animate-pulse rounded-[22px] bg-surface-2', className)} />
)
