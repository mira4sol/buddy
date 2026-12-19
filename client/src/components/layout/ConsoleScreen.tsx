import { PageTitle } from '#/components/ui/PageTitle'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { Link } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import { ArrowLeft } from 'lucide-react'
import type React from 'react'
import { DesktopHeader } from './DesktopHeader'
import { DesktopPage } from './DesktopPage'
import { MobileScreen } from './MobileScreen'

type ConsoleScreenProps = {
  /** Which console, e.g. "Admin console", with its icon. */
  eyebrow: string
  icon: LucideIcon
  title: string
  /** Right side of the header on desktop; under the title on mobile. */
  actions?: React.ReactNode
  children: React.ReactNode
}

/**
 * Frame for the admin and class consoles. Their pages are dense but simple,
 * so one responsive body serves both layouts; only the frame and header differ.
 */
export const ConsoleScreen = ({
  eyebrow,
  icon: Icon,
  title,
  actions,
  children,
}: ConsoleScreenProps) => {
  const isDesktop = useIsDesktop()
  const label = (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={13} /> {eyebrow}
    </span>
  )
  if (isDesktop) {
    return (
      <DesktopPage>
        <DesktopHeader eyebrow={label} title={title} actions={actions} />
        {children}
      </DesktopPage>
    )
  }
  return (
    <MobileScreen>
      <div className="flex items-end justify-between gap-3">
        <PageTitle eyebrow={label} title={title} />
        <Link
          to="/"
          className="mb-1.5 flex items-center gap-1 text-[13px] font-semibold text-ink-2"
        >
          <ArrowLeft size={14} /> Buddy
        </Link>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      {children}
    </MobileScreen>
  )
}
