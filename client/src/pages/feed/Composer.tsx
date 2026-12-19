import { useState } from 'react'
import { useMe } from '#/hooks/me/useMe'
import { useAction } from '#/hooks/useAction'
import { createPost } from '#/services/feed.service'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'

const MAX = 2000

/** Shares a note with the class. Finished weeks post themselves. */
export const Composer = () => {
  const me = useMe()
  const [body, setBody] = useState('')
  const post = useAction(createPost, () => ({ title: 'Note shared', sub: 'Your class can see it now' }))
  return (
    <Card className="p-4">
      <form
        className="flex gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (body.trim()) post.mutate(body.trim(), { onSuccess: () => setBody('') })
        }}
      >
        <Avatar name={me.name} src={me.avatar} size={36} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <textarea
            aria-label="New note"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={MAX}
            rows={body ? 3 : 1}
            placeholder="Share a note, a formula or a tip with your class"
            className="w-full resize-none bg-transparent pt-2 text-[14px] leading-5 outline-none placeholder:text-ink-2"
          />
          {body ? (
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-ink-3">
                {body.length}/{MAX}
              </span>
              <Button type="submit" size="sm" disabled={post.isPending || !body.trim()} className="px-4 disabled:opacity-40">
                {post.isPending ? 'Posting…' : 'Post'}
              </Button>
            </div>
          ) : null}
        </div>
      </form>
    </Card>
  )
}
