import { createFileRoute } from '@tanstack/react-router'
import { ApiError } from '#/lib/api'
import { getInvitePreview } from '#/services/auth.service'
import { JoinPage } from '#/pages/auth/JoinPage'

const JoinRoute = () => <JoinPage token={Route.useParams().token} invite={Route.useLoaderData()} />

/** Public: what the link is for. null when no such link exists. */
export const Route = createFileRoute('/join/$token')({
  loader: async ({ params }) => {
    try {
      return await getInvitePreview(params.token)
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) return null
      throw error
    }
  },
  component: JoinRoute,
})
