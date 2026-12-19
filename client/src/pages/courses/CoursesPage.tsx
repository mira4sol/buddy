import { useIsDesktop } from '#/hooks/useIsDesktop'
import { CoursesDesktop } from './CoursesDesktop'
import { CoursesMobile } from './CoursesMobile'

export const CoursesPage = () => (useIsDesktop() ? <CoursesDesktop /> : <CoursesMobile />)
