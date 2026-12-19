import { cn } from '#/lib/cn'
import type React from 'react'

type DesktopPageProps = { children: React.ReactNode; className?: string }

/** Main-area padding shared by every desktop screen that has the sidebar. */
export const DesktopPage = ({ children, className }: DesktopPageProps) => (
  <div className={cn('mx-auto flex max-w-[1192px] animate-screen-in flex-col gap-6 px-10 pb-10 pt-7', className)}>
    {children}
  </div>
)
