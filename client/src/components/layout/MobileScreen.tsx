import { cn } from '#/lib/cn'
import type React from 'react'

type MobileScreenProps = { children: React.ReactNode; className?: string }

/** Padded, centred column for a mobile screen (clears the bottom tab bar). */
export const MobileScreen = ({ children, className }: MobileScreenProps) => (
  <div
    className={cn(
      'mx-auto flex max-w-[640px] animate-screen-in flex-col gap-3.5 px-5 pb-[110px] pt-[calc(env(safe-area-inset-top)+20px)]',
      className,
    )}
  >
    {children}
  </div>
)
