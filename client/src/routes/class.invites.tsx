import { createFileRoute } from '@tanstack/react-router'
import { ClassInvitesPage } from '#/pages/class/ClassInvitesPage'

export const Route = createFileRoute('/class/invites')({ component: ClassInvitesPage })
