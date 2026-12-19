import { createFileRoute } from '@tanstack/react-router'
import { SchoolPage } from '#/pages/school/SchoolPage'

export const Route = createFileRoute('/school/')({ component: SchoolPage })
