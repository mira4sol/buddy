import { createFileRoute } from '@tanstack/react-router'
import { loadTerm } from '#/lib/guards'
import { CoursesPage } from '#/pages/courses/CoursesPage'

export const Route = createFileRoute('/_app/courses/')({ loader: loadTerm, component: CoursesPage })
