import { createFileRoute, notFound } from '@tanstack/react-router'
import { ApiError } from '#/lib/api'
import { meQueries } from '#/hooks/me/queries'
import { UserProfilePage } from '#/pages/profile/UserProfilePage'

const UserProfileRoute = () => <UserProfilePage userId={Route.useParams().userId} />

export const Route = createFileRoute('/_app/u/$userId')({
  loader: async ({ context, params }) => {
    try {
      await context.queryClient.ensureQueryData(meQueries.userProfile(params.userId))
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400)) throw notFound()
      throw error
    }
  },
  component: UserProfileRoute,
})
