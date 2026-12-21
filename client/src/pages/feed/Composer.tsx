import { Code2, Sigma } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '#/lib/cn'
import { shortCode } from '#/lib/labels'
import { useMe } from '#/hooks/me/useMe'
import { useAction } from '#/hooks/useAction'
import { createPost } from '#/services/feed.service'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { RichText, hasRichFormatting } from '#/components/ui/RichText'
import type { Course, PostTag } from '#/types/api'
import { FormulaHelper, insertCodeBlock, insertFormula } from './FormulaHelper'
import { handleEditorKeyDown, resizeTextarea } from './editorKeys'
import { POST_TAGS, availablePostTags } from './postMeta'

const MAX = 2000

type ComposerProps = {
  courses: ReadonlyArray<Course>
  defaultCourseId?: string | null
}

/** Shares a note, question, formula or announcement with the class. Finished weeks post themselves. */
export const Composer = ({ courses, defaultCourseId = null }: ComposerProps) => {
  const me = useMe()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [body, setBody] = useState('')
  const [tag, setTag] = useState<PostTag>('note')
  const [courseId, setCourseId] = useState<string | null>(defaultCourseId)
  const [showFormula, setShowFormula] = useState(false)
  const tags = availablePostTags(me.canManageMyClass)

  const post = useAction(createPost, () => ({
    title: tag === 'announcement' ? 'Announcement posted' : tag === 'question' ? 'Question posted' : 'Note shared',
    sub: 'Your class can see it now',
  }))

  const isOpen = expanded || body.length > 0 || showFormula
  const showPreview = isOpen && hasRichFormatting(body)

  useEffect(() => {
    if (isOpen) resizeTextarea(textareaRef.current)
    else if (textareaRef.current) textareaRef.current.style.height = ''
  }, [body, isOpen])

  const applySelection = (next: string, selectionStart: number, selectionEnd: number) => {
    if (next.length > MAX) return
    setExpanded(true)
    setBody(next)
    requestAnimationFrame(() => {
      const target = textareaRef.current
      if (!target) return
      target.focus()
      target.setSelectionRange(selectionStart, selectionEnd)
    })
  }

  const applyEdit = (transform: (val: string, start: number, end: number) => { next: string; caret: number }) => {
    const el = textareaRef.current
    const start = el ? el.selectionStart : body.length
    const end = el ? el.selectionEnd : body.length
    const { next, caret } = transform(body, start, end)
    applySelection(next, caret, caret)
  }

  const submit = () => {
    const trimmed = body.trim()
    if (!trimmed || post.isPending) return
    post.mutate(
      { body: trimmed, tag, courseId },
      {
        onSuccess: () => {
          setBody('')
          setTag('note')
          setCourseId(defaultCourseId)
          setShowFormula(false)
          setExpanded(false)
        },
      },
    )
  }

  return (
    <Card className="p-4">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="flex items-start gap-3">
          <Avatar name={me.name} src={me.avatar} size={36} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            {isOpen ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {tags.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTag(t.value)}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-[11px] font-semibold transition',
                      tag === t.value ? 'bg-ink text-hl' : 'bg-surface-2 text-ink-2 hover:text-ink',
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ) : null}
            <textarea
              ref={textareaRef}
              aria-label="New note"
              value={body}
              onFocus={() => setExpanded(true)}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) =>
                handleEditorKeyDown(e, body, MAX, (r) => applySelection(r.next, r.selectionStart, r.selectionEnd), submit)
              }
              maxLength={MAX}
              rows={isOpen ? 3 : 1}
              placeholder={POST_TAGS[tag].placeholder}
              className="w-full resize-none overflow-y-auto bg-transparent pt-1.5 text-[14px] leading-5 outline-none placeholder:text-ink-2"
            />
          </div>
        </div>

        {!isOpen ? (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5 pl-12">
            {tags.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setTag(t.value)
                  setExpanded(true)
                  requestAnimationFrame(() => textareaRef.current?.focus())
                }}
                className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-ink-2 transition hover:bg-hl-soft hover:text-ink"
              >
                {t.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setExpanded(true)
                setShowFormula(true)
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-hl-soft"
            >
              <Sigma size={12} /> Formula
            </button>
          </div>
        ) : (
          <>
            {showFormula ? (
              <FormulaHelper
                onInsert={(tex, centered) => {
                  applyEdit((v, s, e) => insertFormula(v, s, e, tex, centered))
                  setShowFormula(false)
                }}
                onClose={() => setShowFormula(false)}
              />
            ) : null}

            {showPreview ? (
              <div className="rounded-2xl border border-line bg-paper/60 px-3.5 py-2.5">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-[.06em] text-ink-3">Preview</div>
                <RichText text={body} />
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
              <button
                type="button"
                aria-pressed={showFormula}
                onClick={() => setShowFormula((v) => !v)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition',
                  showFormula ? 'bg-ink text-hl' : 'bg-surface-2 text-ink hover:bg-hl-soft',
                )}
              >
                <Sigma size={13} /> Formula
              </button>
              <button
                type="button"
                onClick={() => applyEdit(insertCodeBlock)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-[12px] font-medium text-ink transition hover:bg-hl-soft"
              >
                <Code2 size={13} /> Code
              </button>
              {courses.length > 0 ? (
                <select
                  aria-label="Tag a course"
                  value={courseId ?? ''}
                  onChange={(e) => setCourseId(e.target.value || null)}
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
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[11px] text-ink-3">
                  {body.length}/{MAX}
                </span>
                <Button type="submit" size="sm" disabled={post.isPending || !body.trim()} className="px-4 disabled:opacity-40">
                  {post.isPending ? 'Posting…' : 'Post'}
                </Button>
              </div>
            </div>
          </>
        )}
      </form>
    </Card>
  )
}
