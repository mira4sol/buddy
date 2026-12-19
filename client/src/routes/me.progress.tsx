import { createFileRoute } from '@tanstack/react-router'
import { ProgressPage } from '#/pages/me/ProgressPage'

export const Route = createFileRoute('/me/progress')({ component: ProgressPage })
