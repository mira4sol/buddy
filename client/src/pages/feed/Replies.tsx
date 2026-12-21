import { useQuery } from '@tanstack/react-query'
import { SendHorizontal, Sigma, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { cn } from '#/lib/cn'
import { formatAgo } from '#/lib/date'
import { roleLabel } from '#/lib/labels'
import { feedQueries } from '#/hooks/feed/queries'
import { useAction } from '#/hooks/useAction'
import { useNow } from '#/hooks/useNow'
import { createReply, deleteReply } from '#/services/feed.service'
import { Avatar } from '#/components/ui/Avatar'
import { IconButton } from '#/components/ui/IconButton'
import { RichText, hasRichFormatting } from '#/components/ui/RichText'
import { Skeleton } from '#/components/ui/Skeleton'
import { controlClass } from '#/components/ui/formStyles'
import { FormulaHelper, insertFormula } from './FormulaHelper'

const MAX_REPLY = 1000

/** A post's replies and the box to add one; loaded when opened. */
export const Replies = ({ postId, isQuestion = false }: { postId: string; isQuestion?: boolean }) => {
  const now = useNow()
  const inputRef = useRef<HTMLInputElement>(null)
  const { data: replies } = useQuery(feedQueries.replies(postId))
  const [body, setBody] = useState('')
  const [showFormula, setShowFormula] = useState(false)
  const send = useAction((text: string) => createReply(postId, text))
  const remove = useAction(deleteReply, () => ({ title: 'Reply deleted' }))

  const applyEdit = (transform: (val: string, start: number, end: number) => { next: string; caret: number }) => {
    const el = inputRef.current
    const start = el?.selectionStart ?? body.length
    const end = el?.selectionEnd ?? body.length
    const { next, caret } = transform(body, start, end)
    if (next.length > MAX_REPLY) return
    setBody(next)
    requestAnimationFrame(() => {
      const target = inputRef.current
      if (!target) return
      target.focus()
      target.setSelectionRange(caret, caret)
    })
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line pt-3">
      {replies ? (
        replies.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {replies.map((r) => (
              <li key={r.id} className="flex items-start gap-2.5">
                <Avatar name={r.author} src={r.avatar} size={28} />
                <div className="min-w-0 flex-1 text-[13px] leading-[18px]">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <b className="font-semibold">{r.author}</b>
                    {r.authorRole && r.authorRole !== 'student' ? (
                      <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold text-ink-2">
                        {roleLabel[r.authorRole]}
                      </span>
                    ) : null}
                    <span className="text-[11px] text-ink-3">
                      {r.authorGroup ? `${r.authorGroup} · ` : ''}
                      {formatAgo(r.createdAt, now)}
                    </span>
                  </div>
                  <RichText text={r.body} className="mt-0.5 text-[13px] leading-[19px]" />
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

      {showFormula ? (
        <FormulaHelper
          onInsert={(tex, centered) => {
            applyEdit((v, s, e) => insertFormula(v, s, e, tex, centered))
            setShowFormula(false)
          }}
          onClose={() => setShowFormula(false)}
        />
      ) : null}

      {hasRichFormatting(body) ? (
        <div className="rounded-xl border border-line bg-paper/60 px-3 py-2">
          <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-[.06em] text-ink-3">Preview</div>
          <RichText text={body} className="text-[13px] leading-[19px]" />
        </div>
      ) : null}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (body.trim()) {
            send.mutate(body.trim(), {
              onSuccess: () => {
                setBody('')
                setShowFormula(false)
              },
            })
          }
        }}
      >
        <input
          ref={inputRef}
          aria-label={isQuestion ? 'Write an answer' : 'Write a reply'}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={MAX_REPLY}
          placeholder={isQuestion ? 'Write an answer' : 'Write a reply'}
          className={controlClass}
        />
        <IconButton
          label="Insert formula"
          size={44}
          onClick={() => setShowFormula((v) => !v)}
          className={cn(showFormula ? 'bg-ink text-hl' : 'bg-surface-2 text-ink')}
        >
          <Sigma size={16} />
        </IconButton>
        <IconButton label="Send reply" type="submit" size={44} disabled={send.isPending || !body.trim()} className="bg-ink text-hl disabled:opacity-40">
          <SendHorizontal size={17} />
        </IconButton>
      </form>
    </div>
  )
}
