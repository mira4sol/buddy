import { createFileRoute, redirect } from '@tanstack/react-router'
import { loadMe } from '#/lib/guards'
import { LoginPage } from '#/pages/auth/LoginPage'

const LoginRoute = () => <LoginPage error={Route.useSearch().error} />

export const Route = createFileRoute('/login')({
  validateSearch: (search): { error?: string } => (typeof search.error === 'string' ? { error: search.error } : {}),
  beforeLoad: async ({ context }) => {
    if (await loadMe(context.queryClient)) throw redirect({ to: '/' })
  },
  component: LoginRoute,
})
