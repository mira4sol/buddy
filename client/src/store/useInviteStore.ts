import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { dayKey } from '#/lib/date'
import { newInviteToken } from '#/lib/invites'
import { initialInvites } from '#/lib/sample-admin'
import type { InviteLink } from '#/types/study'

export type NewInvite = Pick<InviteLink, 'label' | 'schoolId' | 'department' | 'programme' | 'expiresDay'>

type InviteState = {
  invites: Array<InviteLink>
  /** Creates a link and returns it. */
  create: (input: NewInvite, createdBy: string) => InviteLink
  revoke: (token: string) => void
}

/**
 * Sign-up links. Kept in localStorage for the sample session so a link made
 * here also opens in another tab; the API replaces this.
 */
export const useInviteStore = create<InviteState>()(
  persist(
    (set) => ({
      invites: initialInvites,
      create: (input, createdBy) => {
        const invite: InviteLink = {
          ...input,
          token: newInviteToken(),
          revokedDay: null,
          createdBy,
          createdDay: dayKey(new Date()),
        }
        set((s) => ({ invites: [invite, ...s.invites] }))
        return invite
      },
      revoke: (token) =>
        set((s) => ({
          invites: s.invites.map((i) => (i.token === token ? { ...i, revokedDay: dayKey(new Date()) } : i)),
        })),
    }),
    { name: 'quad-sample-invites', storage: createJSONStorage(() => localStorage) },
  ),
)
