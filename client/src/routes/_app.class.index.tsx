import { createFileRoute } from '@tanstack/react-router'
import { ClassCoursesPage } from '#/pages/class/ClassCoursesPage'

export const Route = createFileRoute('/_app/class/')({ component: ClassCoursesPage })
