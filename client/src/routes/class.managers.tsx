import { createFileRoute } from '@tanstack/react-router'
import { ClassManagersPage } from '#/pages/class/ClassManagersPage'

export const Route = createFileRoute('/class/managers')({ component: ClassManagersPage })
