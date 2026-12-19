import { useIsDesktop } from '#/hooks/useIsDesktop'
import { useTerm } from '#/hooks/study/useTerm'
import { NotFound } from '#/components/layout/NotFound'
import { CourseDesktop } from './CourseDesktop'
import { CourseMobile } from './CourseMobile'

export const CoursePage = ({ courseId }: { courseId: string }) => {
  const isDesktop = useIsDesktop()
  const { summaries, currentWeek } = useTerm()
  const summary = summaries.find((s) => s.course.id === courseId)
  // A moderator can remove the course while it is open.
  if (!summary) return <NotFound />
  return isDesktop ? (
    <CourseDesktop summary={summary} currentWeek={currentWeek} />
  ) : (
    <CourseMobile summary={summary} currentWeek={currentWeek} />
  )
}
