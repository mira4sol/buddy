import { createFileRoute } from '@tanstack/react-router'
import { JoinPage } from '#/pages/join/JoinPage'

const JoinRoute = () => <JoinPage token={Route.useParams().token} />

export const Route = createFileRoute('/join/$token')({ component: JoinRoute })
