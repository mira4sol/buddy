import { useIsDesktop } from '#/hooks/useIsDesktop'
import type { Course } from '#/types/study'
import { CourseDesktop } from './CourseDesktop'
import { CourseMobile } from './CourseMobile'

export const CoursePage = ({ course }: { course: Course }) =>
  useIsDesktop() ? <CourseDesktop course={course} /> : <CourseMobile course={course} />
