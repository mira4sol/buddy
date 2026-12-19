import { ChevronLeft } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'

type BackLinkProps = { to: LinkProps['to']; label: string }

/** "‹ Label" back link at the top of a mobile screen. */
export const BackLink = ({ to, label }: BackLinkProps) => (
  <Link to={to} className="flex items-center gap-1 self-start text-[15px] text-ink-2">
    <ChevronLeft size={22} strokeWidth={2.2} className="text-ink" />
    {label}
  </Link>
)
