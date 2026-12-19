import { Card } from './Card'
import type { LucideIcon } from 'lucide-react'
import type React from 'react'

type EmptyStateProps = { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }

/** Says why a list is empty and what fills it. */
export const EmptyState = ({ icon: Icon, title, children, action }: EmptyStateProps) => (
  <Card className="flex flex-col items-center gap-3 p-10 text-center">
    <span className="flex size-12 items-center justify-center rounded-2xl bg-hl">
      <Icon size={22} />
    </span>
    <h2 className="text-[17px] font-semibold">{title}</h2>
    {children ? <p className="max-w-[380px] text-[13px] leading-5 text-ink-2">{children}</p> : null}
    {action}
  </Card>
)
