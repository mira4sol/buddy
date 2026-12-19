import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { Fragment } from 'react'
import { useStudyStore } from '#/store/useStudyStore'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import type { LinkProps } from '@tanstack/react-router'

type Crumb = { label: string; to?: LinkProps['to'] }

type BreadcrumbBarProps = { back: LinkProps['to']; crumbs: Array<Crumb> }

/** Desktop top bar for drill-down screens: back button, path, coins, avatar. */
export const BreadcrumbBar = ({ back, crumbs }: BreadcrumbBarProps) => {
  const coins = useStudyStore((s) => s.coins)
  return (
    <header className="flex h-10 items-center justify-between">
      <div className="flex items-center gap-4">
        <Link
          to={back}
          aria-label="Back"
          className="flex size-9 items-center justify-center rounded-full bg-surface shadow-card"
        >
          <ChevronLeft size={18} strokeWidth={2.2} />
        </Link>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[14px]">
          {crumbs.map((crumb, i) => (
            <Fragment key={crumb.label}>
              {i > 0 && <span className="text-ink-3">/</span>}
              {crumb.to ? (
                <Link to={crumb.to} className="text-ink-2 hover:text-ink">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page" className="font-semibold">
                  {crumb.label}
                </span>
              )}
            </Fragment>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <CoinBalance coins={coins} className="h-10 border border-line pl-3 pr-3.5 text-[14px] shadow-none" />
        <ProfileAvatarLink />
      </div>
    </header>
  )
}
