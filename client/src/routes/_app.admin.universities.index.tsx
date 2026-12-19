import { createFileRoute } from '@tanstack/react-router'
import { AdminUniversitiesPage } from '#/pages/admin/AdminUniversitiesPage'

export const Route = createFileRoute('/_app/admin/universities/')({ component: AdminUniversitiesPage })
