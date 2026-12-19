import { createFileRoute } from '@tanstack/react-router'
import { loadTerm } from '#/lib/guards'
import { ProgressPage } from '#/pages/me/ProgressPage'

export const Route = createFileRoute('/_app/me/progress')({ loader: loadTerm, component: ProgressPage })
