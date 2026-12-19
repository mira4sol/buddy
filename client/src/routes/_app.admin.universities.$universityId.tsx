import { createFileRoute } from '@tanstack/react-router'
import { AdminUniversityPage } from '#/pages/admin/AdminUniversityPage'

const UniversityRoute = () => <AdminUniversityPage universityId={Route.useParams().universityId} />

export const Route = createFileRoute('/_app/admin/universities/$universityId')({ component: UniversityRoute })
