import { createFileRoute } from '@tanstack/react-router'
import { DepartmentPage } from '#/pages/department/DepartmentPage'

export const Route = createFileRoute('/school/ai')({ component: DepartmentPage })
