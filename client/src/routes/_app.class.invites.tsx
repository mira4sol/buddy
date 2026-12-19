import { createFileRoute } from '@tanstack/react-router'
import { ClassInvitesPage } from '#/pages/class/ClassInvitesPage'

export const Route = createFileRoute('/_app/class/invites')({ component: ClassInvitesPage })
