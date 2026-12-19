import { termName } from '#/lib/labels'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { useTerm } from '#/hooks/study/useTerm'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { BackLink } from '#/components/ui/BackLink'
import { PageTitle } from '#/components/ui/PageTitle'
import { CourseProgressList, SemesterRingCard } from './ProgressSections'

export const ProgressPage = () => {
  const term = useTerm()
  const isDesktop = useIsDesktop()
  const top = (
    <>
      <BackLink to="/me" label="Me" />
      <PageTitle eyebrow={`${termName(term)} · ${term.session}`} title="Progress" />
    </>
  )
  if (isDesktop) {
    return (
      <DesktopPage>
        {top}
        <div className="grid items-start gap-6 xl:grid-cols-[400px_minmax(0,1fr)]">
          <SemesterRingCard term={term} />
          <CourseProgressList term={term} />
        </div>
      </DesktopPage>
    )
  }
  return (
    <MobileScreen>
      {top}
      <SemesterRingCard term={term} />
      <CourseProgressList term={term} />
    </MobileScreen>
  )
}
