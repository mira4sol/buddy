import { inviteUrl } from '#/lib/invites'
import { useToastStore } from '#/store/useToastStore'

/** Copies an invite link to the clipboard and confirms with a toast. */
export const useCopyLink = () => {
  const show = useToastStore((s) => s.show)
  return async (token: string, label: string) => {
    try {
      await navigator.clipboard.writeText(inviteUrl(token))
      show({ title: 'Link copied', sub: label })
    } catch {
      show({ title: 'Couldn’t copy the link', sub: inviteUrl(token) })
    }
  }
}
