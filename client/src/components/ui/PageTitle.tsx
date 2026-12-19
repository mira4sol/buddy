import { cn } from '#/lib/cn'
import { Eyebrow } from './Eyebrow'
import type React from 'react'

type PageTitleProps = {
  eyebrow: React.ReactNode
  title: React.ReactNode
  className?: string
  titleClassName?: string
}

/** Eyebrow + large bold title used at the top of each screen. */
export const PageTitle = ({ eyebrow, title, className, titleClassName }: PageTitleProps) => (
  <div className={className}>
    <Eyebrow>{eyebrow}</Eyebrow>
    <h1
      className={cn(
        'text-[34px] font-bold leading-[41px] tracking-[-0.8px]',
        titleClassName,
      )}
    >
      {title}
    </h1>
  </div>
)
