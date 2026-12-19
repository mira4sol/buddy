import { createFileRoute } from '@tanstack/react-router'
import { loadTerm } from '#/lib/guards'
import { HomePage } from '#/pages/home/HomePage'

export const Route = createFileRoute('/_app/')({ loader: loadTerm, component: HomePage })
