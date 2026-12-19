import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Flame, MessageCircle, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatAgo } from '#/lib/date'
import { shortCode } from '#/lib/labels'
import { feedQueries } from '#/hooks/feed/queries'
import { useMe } from '#/hooks/me/useMe'
import { useAction } from '#/hooks/useAction'
import { useNow } from '#/hooks/useNow'
import { deletePost, setReaction } from '#/services/feed.service'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { Pill } from '#/components/ui/Pill'
import { Tag } from '#/components/ui/Tag'
import type { InfiniteData } from '@tanstack/react-query'
import type { Page, Post } from '#/types/api'
import { Replies } from './Replies'

/** Shows the reaction at once; the next refresh brings the server's count. */
const useReact = (post: Post) => {
  const queryClient = useQueryClient()
  const write = (on: boolean) =>
    queryClient.setQueriesData<InfiniteData<Page<Post>>>({ queryKey: feedQueries.lists() }, (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.map((p) =>
            p.id === post.id && p.reacted !== on ? { ...p, reacted: on, reactions: p.reactions + (on ? 1 : -1) } : p,
          ),
        })),
      },
    )
  return useMutation({
    mutationFn: (on: boolean) => setReaction(post.id, on),
    onMutate: write,
    onError: (_error, on) => write(!on),
  })
}

const chipClass = 'flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium'

export const PostCard = ({ post }: { post: Post }) => {
  const me = useMe()
  const now = useNow()
  const react = useReact(post)
  const remove = useAction(deletePost, () => ({ title: 'Note deleted' }))
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const win = post.kind === 'win'
  return (
    <Card className="flex flex-col gap-3 p-4 lg:p-5">
      <div className="flex items-center gap-3">
        <Avatar name={post.author} src={post.avatar} size={38} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold">{post.authorId === me.id ? 'You' : post.author}</div>
          <div className="truncate text-[12px] text-ink-2">
            {win && post.courseTitle ? `${post.courseTitle} · ` : ''}
            {formatAgo(post.createdAt, now)}
          </div>
        </div>
        {win ? post.xp ? <Pill className="px-2 py-0.5 text-[11px]">+{post.xp} XP</Pill> : null : <Tag tone="soft">Note</Tag>}
      </div>
      {win ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-hl-soft px-4 py-3 text-[14px] font-medium">
          <Flame size={15} fill="var(--color-ink)" className="shrink-0" />
          Finished {post.courseCode ? shortCode(post.courseCode) : ''} week {post.week}: {post.weekTitle}
        </div>
      ) : (
        <p className="whitespace-pre-wrap break-words text-[14px] leading-[21px]">{post.body}</p>
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-pressed={post.reacted}
          onClick={() => react.mutate(!post.reacted)}
          className={cn(chipClass, post.reacted ? 'bg-hl' : 'bg-surface-2')}
        >
          <Sparkles size={13} /> {win ? 'Well done' : 'Useful'}
          {post.reactions > 0 ? ` · ${post.reactions}` : ''}
        </button>
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={cn(chipClass, 'bg-surface-2')}>
          <MessageCircle size={13} /> Reply{post.replies > 0 ? ` · ${post.replies}` : ''}
        </button>
        {post.canDelete ? (
          <span className="ml-auto flex items-center gap-2">
            {confirming ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setConfirming(false)}>
                  Keep
                </Button>
                <Button variant="behind" size="sm" disabled={remove.isPending} onClick={() => remove.mutate(post.id)}>
                  Delete
                </Button>
              </>
            ) : (
              <IconButton label="Delete note" size={32} onClick={() => setConfirming(true)} className="text-ink-3">
                <Trash2 size={14} />
              </IconButton>
            )}
          </span>
        ) : null}
      </div>
      {open ? <Replies postId={post.id} /> : null}
    </Card>
  )
}
