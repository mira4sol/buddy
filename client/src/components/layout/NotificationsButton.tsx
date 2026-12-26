import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatAgo } from '#/lib/date'
import { meQueries } from '#/hooks/me/queries'
import { useMe } from '#/hooks/me/useMe'
import { useNow } from '#/hooks/useNow'
import { readNotifications } from '#/services/me.service'
import { Avatar } from '#/components/ui/Avatar'
import { BottomSheet } from '#/components/ui/BottomSheet'
import { IconButton } from '#/components/ui/IconButton'
import { Skeleton } from '#/components/ui/Skeleton'
import type { Notification } from '#/types/api'

const message: Record<Notification['type'], string> = {
  nudge: 'nudged you to get back to reading',
  reply: 'replied to your post',
}

const List = ({ onNavigate }: { onNavigate: () => void }) => {
  const now = useNow()
  const { data } = useQuery(meQueries.notifications())
  if (!data) return <Skeleton className="h-32" />
  if (data.length === 0) {
    return <p className="rounded-2xl bg-surface p-6 text-center text-[13px] text-ink-2">Nothing yet. Nudges and replies show up here.</p>
  }
  return (
    <ul className="flex max-h-[60dvh] flex-col gap-1.5 overflow-y-auto">
      {data.map((n) => {
        const rowClass = cn('flex items-center gap-3 rounded-2xl p-3', n.read ? 'bg-surface' : 'bg-hl-soft ring-1 ring-hl')
        const content = (
          <>
            <Avatar name={n.actor} src={n.avatar} size={36} />
            <span className="text-[13px] leading-[18px]">
              <b className="font-semibold">{n.actor}</b> {message[n.type]}
              <span className="block text-[11px] text-ink-2">{formatAgo(n.createdAt, now)}</span>
            </span>
          </>
        )
        return (
          <li key={n.id}>
            {n.type === 'reply' && n.postId ? (
              <Link
                to="/feed"
                search={{ post: n.postId, filter: n.postKind === 'win' ? 'wins' : undefined }}
                onClick={onNavigate}
                className={cn(rowClass, 'transition hover:brightness-95')}
              >
                {content}
              </Link>
            ) : (
              <div className={rowClass}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Bell with a dot for unread; closing the sheet marks everything read. */
export const NotificationsButton = ({ className }: { className?: string }) => {
  const { unread } = useMe()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const read = useMutation({
    mutationFn: readNotifications,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQueries.all() }),
  })
  const close = () => {
    setOpen(false)
    if (open && unread > 0) read.mutate()
  }
  return (
    <>
      <IconButton
        label={unread > 0 ? `Notifications, ${unread} unread` : 'Notifications'}
        size={40}
        className={cn('relative border border-line', className)}
        onClick={() => setOpen(true)}
      >
        <Bell size={17} />
        {unread > 0 ? <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-hl ring-[1.5px] ring-ink" /> : null}
      </IconButton>
      <BottomSheet open={open} onClose={close} title="Notifications">
        {open ? <List onNavigate={close} /> : null}
      </BottomSheet>
    </>
  )
}
