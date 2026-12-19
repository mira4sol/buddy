import { createFileRoute } from '@tanstack/react-router'
import { AdminSchoolPage } from '#/pages/admin/AdminSchoolPage'

const SchoolRoute = () => <AdminSchoolPage schoolId={Route.useParams().schoolId} />

export const Route = createFileRoute('/_app/admin/schools/$schoolId')({ component: SchoolRoute })
