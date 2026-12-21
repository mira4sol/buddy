import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ChevronRight,
  Code2,
  Flame,
  Hand,
  MessageCircle,
  Pencil,
  Pin,
  PinOff,
  Sigma,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '#/lib/cn'
import { formatAgo } from '#/lib/date'
import { roleLabel, shortCode } from '#/lib/labels'
import { feedQueries } from '#/hooks/feed/queries'
import { useMe } from '#/hooks/me/useMe'
import { useAction } from '#/hooks/useAction'
import { useNow } from '#/hooks/useNow'
import { deletePost, setPostPinned, setReaction, updatePost } from '#/services/feed.service'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { Pill } from '#/components/ui/Pill'
import { RichText, hasRichFormatting } from '#/components/ui/RichText'
import type { InfiniteData } from '@tanstack/react-query'
import type { Course, Page, Post, PostTag } from '#/types/api'
import { FormulaHelper, insertCodeBlock, insertFormula } from './FormulaHelper'
import { Replies } from './Replies'
import { handleEditorKeyDown, resizeTextarea } from './editorKeys'
import { POST_TAGS, availablePostTags } from './postMeta'

const MAX = 2000
const COLLAPSED_MAX_PX = 220

type CollapsibleBodyProps = {
  text: string
  fadeTone: 'surface' | 'paper'
  className?: string
  defaultExpanded?: boolean
}

/** Clamps tall notes/code/formulas smoothly like X & Facebook without slicing mid-formula or mid-code. */
const CollapsibleBody = ({ text, fadeTone, className, defaultExpanded = false }: CollapsibleBodyProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setOverflows(el.scrollHeight > COLLAPSED_MAX_PX + 24)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [text])

  const clamped = overflows && !expanded
  return (
    <div>
      <div className="relative">
        <div ref={ref} className={cn(clamped && 'max-h-[220px] overflow-hidden')}>
          <RichText text={text} className={className} />
        </div>
        {clamped ? (
          <div
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t to-transparent',
              fadeTone === 'paper' ? 'from-paper via-paper/85' : 'from-surface via-surface/85',
            )}
          />
        ) : null}
      </div>
      {overflows ? (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 text-[13px] font-semibold text-ink underline decoration-ink-3 underline-offset-2 hover:decoration-ink"
        >
          {expanded ? 'Show less' : 'Show more'}
        </button>
      ) : null}
    </div>
  )
}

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

const chipClass = 'flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition'

type PostCardProps = {
  post: Post
  courses: ReadonlyArray<Course>
  initialOpen?: boolean
  highlighted?: boolean
}

export const PostCard = ({ post, courses, initialOpen = false, highlighted = false }: PostCardProps) => {
  const me = useMe()
  const now = useNow()
  const cardRef = useRef<HTMLDivElement>(null)
  const editRef = useRef<HTMLTextAreaElement>(null)
  const react = useReact(post)
  const remove = useAction(deletePost, () => ({ title: 'Note deleted' }))
  const pin = useAction(
    (next: boolean) => setPostPinned(post.id, next),
    (res) => ({ title: res.pinned ? 'Post pinned' : 'Post unpinned' }),
  )
  const saveEdit = useAction(
    (input: { body: string; tag: PostTag; courseId: string | null }) => updatePost(post.id, input),
    () => ({ title: 'Note updated' }),
  )

  const [open, setOpen] = useState(initialOpen)
  const [confirming, setConfirming] = useState(false)
  const [editing, setEditing] = useState(false)
  const [draftBody, setDraftBody] = useState(post.body ?? '')
  const [draftTag, setDraftTag] = useState<PostTag>(post.tag ?? 'note')
  const [draftCourseId, setDraftCourseId] = useState<string | null>(post.courseId)
  const [showFormula, setShowFormula] = useState(false)

  useEffect(() => {
    if (initialOpen) setOpen(true)
  }, [initialOpen])

  useEffect(() => {
    if (highlighted && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [highlighted])

  useEffect(() => {
    if (editing) resizeTextarea(editRef.current)
  }, [draftBody, editing])

  const win = post.kind === 'win'
  const isQuestion = !win && post.tag === 'question'
  const unanswered = isQuestion && post.replies === 0
  const tagMeta = post.tag ? POST_TAGS[post.tag] : POST_TAGS.note
  const tags = availablePostTags(me.canManageMyClass)

  const startEdit = () => {
    setDraftBody(post.body ?? '')
    setDraftTag(post.tag ?? 'note')
    setDraftCourseId(post.courseId)
    setShowFormula(false)
    setEditing(true)
    requestAnimationFrame(() => editRef.current?.focus())
  }

  const applySelection = (next: string, selectionStart: number, selectionEnd: number) => {
    if (next.length > MAX) return
    setDraftBody(next)
    requestAnimationFrame(() => {
      const target = editRef.current
      if (!target) return
      target.focus()
      target.setSelectionRange(selectionStart, selectionEnd)
    })
  }

  const applyEdit = (transform: (val: string, start: number, end: number) => { next: string; caret: number }) => {
    const el = editRef.current
    const start = el ? el.selectionStart : draftBody.length
    const end = el ? el.selectionEnd : draftBody.length
    const { next, caret } = transform(draftBody, start, end)
    applySelection(next, caret, caret)
  }

  const subtitleParts = [
    win && post.courseTitle ? post.courseTitle : post.authorGroup,
    formatAgo(post.createdAt, now),
  ].filter(Boolean)

  return (
    <div ref={cardRef}>
      <Card className={cn('flex flex-col gap-3 p-4 lg:p-5', highlighted && 'ring-2 ring-hl')}>
        {post.pinned ? (
          <div className="-mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-ink-2">
            <Pin size={12} className="text-ink" /> Pinned
          </div>
        ) : null}

        <div className="flex items-center gap-3">
          <Avatar name={post.author} src={post.avatar} size={38} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[14px] font-semibold">{post.authorId === me.id ? 'You' : post.author}</span>
              {post.authorRole && post.authorRole !== 'student' ? (
                <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold text-ink-2">
                  {roleLabel[post.authorRole]}
                </span>
              ) : null}
            </div>
            <div className="flex items-center gap-1 truncate text-[12px] text-ink-2">
              <span className="truncate">{subtitleParts.join(' · ')}</span>
              {post.editedAt ? (
                <span
                  title={`Edited ${formatAgo(post.editedAt, now)}`}
                  className="shrink-0 text-[11px] text-ink-3"
                >
                  · Edited
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {win ? (
              post.xp ? (
                <Pill className="px-2 py-0.5 text-[11px]">+{post.xp} XP</Pill>
              ) : null
            ) : (
              <>
                {post.courseId && post.courseCode ? (
                  <Link
                    to="/courses/$courseId"
                    params={{ courseId: post.courseId }}
                    className="rounded-full bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink"
                  >
                    {shortCode(post.courseCode)}
                  </Link>
                ) : null}
                <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-semibold', tagMeta.badgeClass)}>
                  {tagMeta.label}
                </span>
              </>
            )}
          </div>
        </div>

        {win ? (
          post.courseId ? (
            <Link
              to="/courses/$courseId"
              params={{ courseId: post.courseId }}
              className="group flex items-center gap-2.5 rounded-xl bg-hl-soft px-4 py-3 text-[14px] font-medium transition hover:bg-hl/40"
            >
              <Flame size={15} fill="var(--color-ink)" className="shrink-0" />
              <span className="flex-1">
                Finished {post.courseCode ? shortCode(post.courseCode) : ''} week {post.week}: {post.weekTitle}
              </span>
              <ChevronRight size={15} className="shrink-0 text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-ink" />
            </Link>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl bg-hl-soft px-4 py-3 text-[14px] font-medium">
              <Flame size={15} fill="var(--color-ink)" className="shrink-0" />
              Finished {post.courseCode ? shortCode(post.courseCode) : ''} week {post.week}: {post.weekTitle}
            </div>
          )
        ) : editing ? (
          <form
            className="flex flex-col gap-2.5"
            onSubmit={(e) => {
              e.preventDefault()
              const trimmed = draftBody.trim()
              if (!trimmed) return
              saveEdit.mutate({ body: trimmed, tag: draftTag, courseId: draftCourseId }, { onSuccess: () => setEditing(false) })
            }}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setDraftTag(t.value)}
                  className={cn(
                    'rounded-full px-2.5 py-1 text-[11px] font-semibold transition',
                    draftTag === t.value ? 'bg-ink text-hl' : 'bg-surface-2 text-ink-2 hover:text-ink',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <textarea
              ref={editRef}
              aria-label="Edit note"
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              onKeyDown={(e) =>
                handleEditorKeyDown(
                  e,
                  draftBody,
                  MAX,
                  (r) => applySelection(r.next, r.selectionStart, r.selectionEnd),
                  () => {
                    const trimmed = draftBody.trim()
                    if (trimmed && !saveEdit.isPending) {
                      saveEdit.mutate({ body: trimmed, tag: draftTag, courseId: draftCourseId }, { onSuccess: () => setEditing(false) })
                    }
                  },
                )
              }
              maxLength={MAX}
              rows={4}
              className="w-full resize-none overflow-y-auto rounded-2xl border border-line bg-paper/50 p-3 text-[14px] leading-5 outline-none focus:border-ink"
            />
            {showFormula ? (
              <FormulaHelper
                onInsert={(tex, centered) => {
                  applyEdit((v, s, e) => insertFormula(v, s, e, tex, centered))
                  setShowFormula(false)
                }}
                onClose={() => setShowFormula(false)}
              />
            ) : null}
            {hasRichFormatting(draftBody) ? (
              <div className="rounded-2xl border border-line bg-paper/60 px-3.5 py-2.5">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-[.06em] text-ink-3">Preview</div>
                <RichText text={draftBody} />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={showFormula}
                onClick={() => setShowFormula((v) => !v)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold',
                  showFormula ? 'bg-ink text-hl' : 'bg-surface-2 text-ink',
                )}
              >
                <Sigma size={13} /> Formula
              </button>
              <button
                type="button"
                onClick={() => applyEdit(insertCodeBlock)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-[12px] font-medium text-ink"
              >
                <Code2 size={13} /> Code
              </button>
              {courses.length > 0 ? (
                <select
                  aria-label="Tag a course"
                  value={draftCourseId ?? ''}
                  onChange={(e) => setDraftCourseId(e.target.value || null)}
                  className="h-8 max-w-[160px] rounded-full border border-line bg-surface px-2.5 text-[12px] font-medium text-ink outline-none focus:border-ink"
                >
                  <option value="">No course tag</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {shortCode(c.code)} · {c.title}
                    </option>
                  ))}
                </select>
              ) : null}
              <div className="ml-auto flex items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saveEdit.isPending || !draftBody.trim()}>
                  {saveEdit.isPending ? 'Saving…' : 'Save'}
                </Button>
              </div>
            </div>
          </form>
        ) : isQuestion ? (
          <div className="rounded-2xl bg-paper px-4 py-3.5">
            <CollapsibleBody
              text={post.body ?? ''}
              fadeTone="paper"
              className="text-[15px] font-semibold leading-[22px] text-ink"
              defaultExpanded={highlighted}
            />
          </div>
        ) : (
          <CollapsibleBody text={post.body ?? ''} fadeTone="surface" defaultExpanded={highlighted} />
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-pressed={post.reacted}
            onClick={() => react.mutate(!post.reacted)}
            className={cn(chipClass, post.reacted ? 'bg-hl' : 'bg-surface-2 hover:bg-hl-soft')}
          >
            {isQuestion ? <Hand size={13} /> : <Sparkles size={13} />}
            {win ? 'Well done' : isQuestion ? 'Same question' : 'Useful'}
            {post.reactions > 0 ? ` · ${post.reactions}` : ''}
          </button>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={cn(
              chipClass,
              open || unanswered ? 'bg-ink font-semibold text-white hover:opacity-90' : 'bg-surface-2 hover:bg-hl-soft',
            )}
          >
            <MessageCircle size={13} /> {isQuestion ? 'Answer' : 'Reply'}
            {post.replies > 0 ? ` · ${post.replies}` : ''}
          </button>

          {!editing && (post.canPin || post.canEdit || post.canDelete) ? (
            <span className="ml-auto flex items-center gap-1">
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
                <>
                  {post.canPin ? (
                    <IconButton
                      label={post.pinned ? 'Unpin post' : 'Pin post'}
                      size={32}
                      disabled={pin.isPending}
                      onClick={() => pin.mutate(!post.pinned)}
                      className={post.pinned ? 'text-ink' : 'text-ink-3'}
                    >
                      {post.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                    </IconButton>
                  ) : null}
                  {post.canEdit ? (
                    <IconButton label="Edit note" size={32} onClick={startEdit} className="text-ink-3">
                      <Pencil size={14} />
                    </IconButton>
                  ) : null}
                  {post.canDelete ? (
                    <IconButton label="Delete note" size={32} onClick={() => setConfirming(true)} className="text-ink-3">
                      <Trash2 size={14} />
                    </IconButton>
                  ) : null}
                </>
              )}
            </span>
          ) : null}
        </div>
        {open ? <Replies postId={post.id} isQuestion={isQuestion} /> : null}
      </Card>
    </div>
  )
}
