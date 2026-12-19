import { Card } from '#/components/ui/Card'
import { cn } from '#/lib/cn'
import type { LucideIcon } from 'lucide-react'
import type React from 'react'

type StatCardProps = {
  icon: LucideIcon
  value: React.ReactNode
  caption: React.ReactNode
  className?: string
  captionClassName?: string
}

/** Lime icon tile + big value + caption: streak and weekly XP. */
export const StatCard = ({ icon: Icon, value, caption, className, captionClassName }: StatCardProps) => (
  <Card className={cn('flex flex-col gap-2 p-4', className)}>
    <span className="flex size-[34px] items-center justify-center rounded-xl bg-hl">
      <Icon size={18} fill="var(--color-ink)" />
    </span>
    <span className="text-[22px] font-semibold">{value}</span>
    <span className={cn('text-[13px] text-ink-2', captionClassName)}>{caption}</span>
  </Card>
)
