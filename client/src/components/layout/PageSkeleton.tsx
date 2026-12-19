import { useIsDesktop } from '#/hooks/useIsDesktop'
import { Skeleton } from '#/components/ui/Skeleton'
import { DesktopPage } from './DesktopPage'
import { MobileScreen } from './MobileScreen'

/** Shown while a page's data loads: the rough shape of every screen. */
export const PageSkeleton = () => {
  const body = (
    <>
      <span role="status" className="sr-only">
        Loading…
      </span>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-32 rounded-full" />
        <Skeleton className="h-9 w-56 rounded-xl" />
      </div>
    </>
  )
  if (!useIsDesktop()) {
    return (
      <MobileScreen>
        {body}
        <Skeleton className="h-28" />
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </MobileScreen>
    )
  }
  return (
    <DesktopPage>
      {body}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
          <Skeleton className="h-40" />
        </div>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-72" />
          <Skeleton className="h-40" />
        </div>
      </div>
    </DesktopPage>
  )
}
