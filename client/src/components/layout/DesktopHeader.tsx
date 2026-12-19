import { PageTitle } from '#/components/ui/PageTitle'
import type React from 'react'

type DesktopHeaderProps = {
  eyebrow: React.ReactNode
  title: React.ReactNode
  actions?: React.ReactNode
}

export const DesktopHeader = ({ eyebrow, title, actions }: DesktopHeaderProps) => (
  <header className="flex items-center justify-between gap-6">
    <PageTitle eyebrow={eyebrow} title={title} titleClassName="text-[32px] leading-10 tracking-[-0.7px]" />
    {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
  </header>
)
