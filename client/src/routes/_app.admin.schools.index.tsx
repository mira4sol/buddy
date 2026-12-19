import { createFileRoute } from '@tanstack/react-router'
import { AdminSchoolsPage } from '#/pages/admin/AdminSchoolsPage'

export const Route = createFileRoute('/_app/admin/schools/')({ component: AdminSchoolsPage })
