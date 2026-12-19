import type { AdminUser, InviteLink, InviteStatus } from '#/types/study'

/** Active until revoked or past its expiry day (Lagos). */
export const inviteStatus = (invite: InviteLink, today: string): InviteStatus => {
  if (invite.revokedDay !== null) return 'revoked'
  if (invite.expiresDay !== null && invite.expiresDay < today) return 'expired'
  return 'active'
}

/** Accounts created with a link: counted from users, never stored. */
export const inviteUses = (invite: InviteLink, users: ReadonlyArray<AdminUser>) =>
  users.filter((u) => u.inviteToken === invite.token).length

/** Full sign-up URL for a token on this site. */
export const inviteUrl = (token: string) => `${window.location.origin}/join/${token}`

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

/** 12 unambiguous characters from the browser's CSPRNG (the server will issue real tokens). */
export const newInviteToken = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ALPHABET[b % ALPHABET.length]).join('')
