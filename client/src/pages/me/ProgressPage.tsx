import { semester } from '#/lib/sample-data'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { BackLink } from '#/components/ui/BackLink'
import { PageTitle } from '#/components/ui/PageTitle'
import { CourseProgressList, SemesterRingCard, SyncButton, SyncedLine } from './ProgressSections'

const Title = () => (
  <div className="flex items-end justify-between">
    <PageTitle eyebrow={semester.name} title="Progress" />
    <SyncButton />
  </div>
)

export const ProgressPage = () => {
  if (useIsDesktop()) {
    return (
      <DesktopPage>
        <BackLink to="/me" label="Me" />
        <Title />
        <SyncedLine />
        <div className="grid items-start gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
          <SemesterRingCard />
          <CourseProgressList />
        </div>
      </DesktopPage>
    )
  }
  return (
    <MobileScreen>
      <BackLink to="/me" label="Me" />
      <Title />
      <SyncedLine />
      <SemesterRingCard />
      <CourseProgressList />
    </MobileScreen>
  )
}
