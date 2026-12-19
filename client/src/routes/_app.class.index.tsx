import { createFileRoute } from '@tanstack/react-router'
import { ClassCoursesPage } from '#/pages/class/ClassCoursesPage'

export const Route = createFileRoute('/class/')({ component: ClassCoursesPage })
