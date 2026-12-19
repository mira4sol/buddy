import { createFileRoute } from '@tanstack/react-router'
import { loadTerm } from '#/lib/guards'
import { MePage } from '#/pages/me/MePage'

export const Route = createFileRoute('/_app/me/')({ loader: loadTerm, component: MePage })
