import { createFileRoute } from '@tanstack/react-router'
import { ClassGroupsPage } from '#/pages/class/ClassGroupsPage'

export const Route = createFileRoute('/class/groups')({ component: ClassGroupsPage })
