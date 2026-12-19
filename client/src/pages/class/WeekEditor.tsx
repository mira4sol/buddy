import { ChevronDown, ClipboardCheck, FileDown, FileText, Pencil, Plus, Trash2, Video } from 'lucide-react'
import { useState } from 'react'
import { isUntitled, isValidLink } from '#/lib/catalog'
import { cn } from '#/lib/cn'
import { weekItems } from '#/lib/lectures'
import { UNTITLED_WEEK } from '#/store/useCatalogStore'
import { buttonClass } from '#/components/ui/Button'
import { IconButton } from '#/components/ui/IconButton'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { CourseWeek, Lecture, LectureKind, LectureLinks } from '#/types/study'

/** A week has at most this many lectures. */
const MAX_LECTURES = 3

type LinkDraft = { kind: LectureKind; url: string; pdf_url: string; pdf_file_url: string }
type LectureDraft = LinkDraft & { title: string }
type AssessmentDraft = { on: boolean; title: string; url: string }
type Draft = { title: string; lectures: Array<LectureDraft>; link: LinkDraft; assessment: AssessmentDraft }

const linkDraft = (links: LectureLinks, kind: LectureKind | undefined): LinkDraft => ({
  kind: kind ?? 'video_lecture',
  url: links.url ?? '',
  pdf_url: links.pdf_url ?? '',
  pdf_file_url: links.pdf_file_url ?? '',
})

const toDraft = (week: CourseWeek, n: number): Draft => ({
  assessment: week.assessment
    ? { on: true, title: week.assessment.title, url: week.assessment.url ?? '' }
    : { on: false, title: `Assessment ${n}`, url: '' },
  title: week.title === UNTITLED_WEEK ? '' : week.title,
  lectures: week.lectures.map((l) => ({ title: l.title, ...linkDraft(l, l.kind) })),
  link: linkDraft(week, week.kind),
})

const toLinks = (d: LinkDraft): LectureLinks => ({
  url: d.url.trim() || null,
  pdf_url: d.pdf_url.trim() || null,
  pdf_file_url: d.pdf_file_url.trim() || null,
})

const fromDraft = (d: Draft): CourseWeek => {
  const lectures: Array<Lecture> = d.lectures.map((l) => ({ title: l.title.trim(), kind: l.kind, ...toLinks(l) }))
  const assessment = d.assessment.on ? { title: d.assessment.title.trim(), url: d.assessment.url.trim() || null } : null
  // A week with lectures keeps links on each lecture; a title-only week keeps them on itself.
  return lectures.length > 0
    ? { title: d.title.trim(), lectures, assessment }
    : { title: d.title.trim(), kind: d.link.kind, ...toLinks(d.link), lectures, assessment }
}

const LINK_FIELDS = [
  { key: 'url', label: 'Lecture (LMS)', icon: Video, placeholder: 'https://lms.miva.university/mod/…' },
  { key: 'pdf_url', label: 'LMS PDF page', icon: FileText, placeholder: 'https://lms.miva.university/mod/…' },
  { key: 'pdf_file_url', label: 'PDF file', icon: FileDown, placeholder: 'https://…/lecture.pdf' },
] as const

const LinkFields = ({ value, onChange }: { value: LinkDraft; onChange: (next: LinkDraft) => void }) => (
  <div className="grid gap-2.5 md:grid-cols-[150px_repeat(3,minmax(0,1fr))]">
    <label className={fieldClass}>
      Kind
      <select
        value={value.kind}
        onChange={(e) => onChange({ ...value, kind: e.target.value as LectureKind })}
        className={controlClass}
      >
        <option value="video_lecture">Video lecture</option>
        <option value="interactive_learning">Interactive</option>
      </select>
    </label>
    {LINK_FIELDS.map(({ key, label, icon: Icon, placeholder }) => {
      const bad = !isValidLink(value[key].trim())
      return (
        <label key={key} className={fieldClass}>
          <span className="flex items-center gap-1.5">
            <Icon size={13} /> {label}
          </span>
          <input
            type="url"
            inputMode="url"
            value={value[key]}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
            placeholder={placeholder}
            aria-invalid={bad}
            className={controlClass}
          />
          {bad ? <span className="font-medium text-behind">Use a full https:// link.</span> : null}
        </label>
      )
    })}
  </div>
)

const draftIsValid = (d: Draft) =>
  d.title.trim().length > 0 &&
  d.lectures.every((l) => l.title.trim().length > 0) &&
  (!d.assessment.on || (d.assessment.title.trim().length > 0 && isValidLink(d.assessment.url.trim()))) &&
  [d.link, ...d.lectures].every((l) => LINK_FIELDS.every(({ key }) => isValidLink(l[key].trim())))

type WeekEditorProps = {
  week: number
  data: CourseWeek
  /** Which assessment of the course this would be (1 for the first). */
  assessmentNumber: number
  isCurrent: boolean
  onSave: (data: CourseWeek) => void
}

/** One teaching week: a summary row that opens into its title, lectures and links. */
export const WeekEditor = ({ week, data, assessmentNumber, isCurrent, onSave }: WeekEditorProps) => {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [tried, setTried] = useState(false)
  const untitled = isUntitled(data, UNTITLED_WEEK)
  const items = weekItems(data)
  const unlinked = items.filter((_, i) => !(data.lectures.length > 0 ? data.lectures[i].url : data.url)).length

  const close = () => {
    setDraft(null)
    setTried(false)
  }
  const setLecture = (i: number, next: LectureDraft) =>
    setDraft((d) => (d ? { ...d, lectures: d.lectures.map((l, j) => (j === i ? next : l)) } : d))

  return (
    <li className={cn('rounded-[20px] bg-surface shadow-card', draft && 'ring-1 ring-ink')}>
      <div className="flex items-center gap-3 p-3.5 lg:px-5">
        <span
          className={cn(
            'flex size-10 shrink-0 flex-col items-center justify-center rounded-xl text-[13px] font-bold leading-none',
            isCurrent ? 'bg-hl text-ink' : 'bg-paper text-ink-2',
          )}
        >
          <span className="text-[9px] font-semibold uppercase tracking-[.06em]">Wk</span>
          {week}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate text-[15px] font-semibold', untitled && 'font-medium italic text-ink-3')}>
            {untitled ? 'No title yet' : data.title}
          </span>
          <span className="block truncate text-[12px] text-ink-2">
            {data.lectures.length === 0 ? 'Title only' : `${data.lectures.length} ${data.lectures.length === 1 ? 'lecture' : 'lectures'}`}
            {unlinked > 0 ? <span className="text-behind"> · {unlinked} without a lecture link</span> : ' · all linked'}
            {isCurrent ? ' · this week' : ''}
          </span>
        </span>
        {draft ? (
          <IconButton label="Close week editor" size={36} onClick={close}>
            <ChevronDown size={18} className="rotate-180" />
          </IconButton>
        ) : (
          <button type="button" onClick={() => setDraft(toDraft(data, assessmentNumber))} className={buttonClass({ variant: 'outline', size: 'sm' })}>
            <Pencil size={13} /> Edit
          </button>
        )}
      </div>

      {data.assessment && !draft ? (
        <div className="flex items-center gap-3 border-t border-dashed border-line px-3.5 py-3 lg:px-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-hl">
            <ClipboardCheck size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold">{data.assessment.title}</span>
            <span className="block text-[12px] text-ink-2">
              Assessment after week {week}
              {data.assessment.url ? ' · linked' : <span className="text-behind"> · no LMS link yet</span>}
            </span>
          </span>
        </div>
      ) : null}

      {draft ? (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setTried(true)
            if (!draftIsValid(draft)) return
            onSave(fromDraft(draft))
            close()
          }}
          className="flex flex-col gap-4 border-t border-line p-3.5 lg:p-5"
        >
          <label className={fieldClass}>
            Week title
            <input
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="e.g. Measures of dispersion"
              aria-invalid={tried && !draft.title.trim()}
              className={controlClass}
              autoFocus
            />
            {tried && !draft.title.trim() ? <span className="font-medium text-behind">Every week needs a title.</span> : null}
          </label>

          {draft.lectures.length === 0 ? (
            <div className="rounded-2xl bg-paper p-3.5">
              <div className="mb-2.5 text-[12px] font-semibold">Week links (no lectures)</div>
              <LinkFields value={draft.link} onChange={(link) => setDraft({ ...draft, link })} />
            </div>
          ) : (
            <ol className="flex flex-col gap-3">
              {draft.lectures.map((lecture, i) => (
                <li key={i} className="rounded-2xl bg-paper p-3.5">
                  <div className="mb-2.5 flex items-end gap-2">
                    <label className={`${fieldClass} flex-1`}>
                      Lecture {i + 1} topic
                      <input
                        value={lecture.title}
                        onChange={(e) => setLecture(i, { ...lecture, title: e.target.value })}
                        placeholder="e.g. Variance and standard deviation"
                        aria-invalid={tried && !lecture.title.trim()}
                        className={controlClass}
                      />
                    </label>
                    <IconButton
                      label={`Remove lecture ${i + 1}`}
                      size={44}
                      onClick={() => setDraft({ ...draft, lectures: draft.lectures.filter((_, j) => j !== i) })}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                  <LinkFields value={lecture} onChange={(next) => setLecture(i, { ...lecture, ...next })} />
                </li>
              ))}
            </ol>
          )}

          <div className={cn('rounded-2xl border border-dashed p-3.5', draft.assessment.on ? 'border-ink bg-hl-soft' : 'border-line')}>
            <label className="flex cursor-pointer items-center gap-2.5 text-[13px] font-semibold">
              <input
                type="checkbox"
                checked={draft.assessment.on}
                onChange={(e) => setDraft({ ...draft, assessment: { ...draft.assessment, on: e.target.checked } })}
                className="size-4 accent-ink"
              />
              <ClipboardCheck size={16} /> Assessment after week {week}
              <span className="font-normal text-ink-3">Usually after weeks 4 and 9</span>
            </label>
            {draft.assessment.on ? (
              <div className="mt-3 grid gap-2.5 md:grid-cols-2">
                <label className={fieldClass}>
                  Name
                  <input
                    value={draft.assessment.title}
                    onChange={(e) => setDraft({ ...draft, assessment: { ...draft.assessment, title: e.target.value } })}
                    placeholder="Assessment 1"
                    aria-invalid={tried && !draft.assessment.title.trim()}
                    className={controlClass}
                  />
                </label>
                <label className={fieldClass}>
                  <span className="flex items-center gap-1.5">
                    <Video size={13} /> Quiz or assignment (LMS)
                  </span>
                  <input
                    type="url"
                    inputMode="url"
                    value={draft.assessment.url}
                    onChange={(e) => setDraft({ ...draft, assessment: { ...draft.assessment, url: e.target.value } })}
                    placeholder="https://lms.miva.university/mod/quiz/…"
                    aria-invalid={!isValidLink(draft.assessment.url.trim())}
                    className={controlClass}
                  />
                </label>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={draft.lectures.length >= MAX_LECTURES}
              onClick={() =>
                setDraft({
                  ...draft,
                  // The first lecture takes over the week's own links.
                  lectures: [...draft.lectures, { title: '', ...(draft.lectures.length === 0 ? draft.link : linkDraft({}, undefined)) }],
                })
              }
              className={buttonClass({ variant: 'soft', size: 'sm', className: 'disabled:opacity-40' })}
            >
              <Plus size={14} /> Add lecture
            </button>
            <span className="text-[12px] text-ink-3">
              {draft.lectures.length}/{MAX_LECTURES} lectures. Leave none for a title-only week.
            </span>
            <span className="ml-auto flex gap-2">
              <button type="button" onClick={close} className={buttonClass({ variant: 'outline' })}>
                Cancel
              </button>
              <button type="submit" className={buttonClass({ variant: 'ink' })}>
                Save week {week}
              </button>
            </span>
          </div>
          {tried && !draftIsValid(draft) ? (
            <p role="alert" className="text-[12px] font-medium text-behind">
              Fix the highlighted fields to save.
            </p>
          ) : null}
        </form>
      ) : null}
    </li>
  )
}
