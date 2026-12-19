import { API_ROOT, api } from '#/lib/api'
import type { InvitePreview } from '#/types/api'

/** A page load, not a fetch: the browser goes to Google and comes back signed in. */
export const googleSignInUrl = (invite?: string) =>
  `${API_ROOT}/auth/google${invite ? `?${new URLSearchParams({ invite })}` : ''}`

export const getInvitePreview = (token: string) => api.get<InvitePreview>(`/auth/invites/${encodeURIComponent(token)}`)
export const signOut = () => api.post('/auth/sign-out')
