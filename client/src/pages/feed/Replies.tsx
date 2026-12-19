import { useQuery } from '@tanstack/react-query'
import { SendHorizontal, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { formatAgo } from '#/lib/date'
import { feedQueries } from '#/hooks/feed/queries'
import { useAction } from '#/hooks/useAction'
import { useNow } from '#/hooks/useNow'
import { createReply, deleteReply } from '#/services/feed.service'
import { Avatar } from '#/components/ui/Avatar'
import { IconButton } from '#/components/ui/IconButton'
import { Skeleton } from '#/components/ui/Skeleton'
import { controlClass } from '#/components/ui/formStyles'

/** A post's replies and the box to add one; loaded when opened. */
export const Replies = ({ postId }: { postId: string }) => {
  const now = useNow()
  const { data: replies } = useQuery(feedQueries.replies(postId))
  const [body, setBody] = useState('')
  const send = useAction((text: string) => createReply(postId, text))
  const remove = useAction(deleteReply, () => ({ title: 'Reply deleted' }))
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      {replies ? (
        replies.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {replies.map((r) => (
              <li key={r.id} className="flex items-start gap-2.5">
                <Avatar name={r.author} src={r.avatar} size={28} />
                <div className="min-w-0 flex-1 text-[13px] leading-[18px]">
                  <b className="font-semibold">{r.author}</b>{' '}
                  <span className="text-[11px] text-ink-3">{formatAgo(r.createdAt, now)}</span>
                  <p className="whitespace-pre-wrap break-words">{r.body}</p>
                </div>
                {r.canDelete ? (
                  <IconButton label="Delete reply" size={28} disabled={remove.isPending} onClick={() => remove.mutate(r.id)} className="text-ink-3">
                    <Trash2 size={13} />
                  </IconButton>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null
      ) : (
        <Skeleton className="h-9" />
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (body.trim()) send.mutate(body.trim(), { onSuccess: () => setBody('') })
        }}
      >
        <input
          aria-label="Write a reply"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
          placeholder="Write a reply"
          className={controlClass}
        />
        <IconButton label="Send reply" type="submit" size={44} disabled={send.isPending || !body.trim()} className="bg-ink text-hl disabled:opacity-40">
          <SendHorizontal size={17} />
        </IconButton>
      </form>
    </div>
  )
}
