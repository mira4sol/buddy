import { useIsDesktop } from '#/hooks/useIsDesktop'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import {
  BadgesCard,
  ConsoleLinkCards,
  LevelCard,
  ProfileHeader,
  ProgressLinkCard,
  SignOutCard,
  StarsLinkCard,
  StatTiles,
} from './MeSections'

export const MePage = () => {
  if (useIsDesktop()) {
    return (
      <DesktopPage>
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-3.5">
            <div className="py-4">
              <ProfileHeader />
            </div>
            <LevelCard />
            <StarsLinkCard />
            <ProgressLinkCard />
            <StatTiles />
            <SignOutCard />
          </div>
          <BadgesCard />
        </div>
      </DesktopPage>
    )
  }
  return (
    <MobileScreen className="pt-[calc(env(safe-area-inset-top)+30px)]">
      <ProfileHeader />
      <LevelCard />
      <StarsLinkCard />
      <ProgressLinkCard />
      <StatTiles />
      <ConsoleLinkCards />
      <BadgesCard />
      <SignOutCard />
    </MobileScreen>
  )
}
