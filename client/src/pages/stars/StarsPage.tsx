import { useIsDesktop } from '#/hooks/useIsDesktop'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { BackLink } from '#/components/ui/BackLink'
import { PageTitle } from '#/components/ui/PageTitle'
import { StarFactors, StarLevels, StarsHeroCard } from './StarsSections'

const eyebrow = 'Your reading rank'
const title = 'Reader stars'

export const StarsPage = () => {
  if (useIsDesktop()) {
    return (
      <DesktopPage>
        <BackLink to="/ranks" label="Ranks" />
        <DesktopHeader eyebrow={eyebrow} title={title} />
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex flex-col gap-3.5">
            <StarsHeroCard />
            <StarFactors />
          </div>
          <div className="flex flex-col gap-3.5">
            <StarLevels />
          </div>
        </div>
      </DesktopPage>
    )
  }
  return (
    <MobileScreen>
      <BackLink to="/ranks" label="Ranks" />
      <PageTitle eyebrow={eyebrow} title={title} />
      <StarsHeroCard />
      <StarFactors />
      <StarLevels />
    </MobileScreen>
  )
}
