import { createFileRoute } from '@tanstack/react-router'
import { ClassGroupsPage } from '#/pages/class/ClassGroupsPage'

export const Route = createFileRoute('/_app/class/groups')({ component: ClassGroupsPage })
