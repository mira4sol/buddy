import { ChevronDown, ClipboardCheck, FileDown, FileText, Pencil, Plus, Trash2, Video } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { unlinkedIn } from '#/lib/courseHealth'
import { plural, shortCode } from '#/lib/labels'
import { isValidLink } from '#/lib/links'
import { MAX_XP } from '#/lib/xp'
import { useAction } from '#/hooks/useAction'
import { saveWeek } from '#/services/classes.service'
import { Button } from '#/components/ui/Button'
import { FieldError } from '#/components/ui/FieldError'
import { IconButton } from '#/components/ui/IconButton'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { Assessment, Course, CourseWeek, Lecture, LectureKind, WeekInput, XpSettings } from '#/types/api'

// The API enforces the same limits.
const MAX_LECTURES = 8
const MAX_ASSESSMENTS = 4

const kindLabel: Record<LectureKind, string> = {
  video_lecture: 'Video lecture',
  interactive_learning: 'Interactive',
  lab: 'Lab',
  simulation: 'Simulation',
  pdf: 'Reading (PDF)',
}

/** Inputs hold strings; `key` keeps React rows stable while new ones have no id yet. */
type LectureDraft = { key: string; id?: string; title: string; kind: LectureKind; url: string; pdfUrl: string; pdfFileUrl: string }
type AssessmentDraft = { key: string; id?: string; title: string; url: string; xp: string }
type Draft = { title: string; xp: string; lectures: Array<LectureDraft>; assessments: Array<AssessmentDraft> }

const lectureDraft = (l?: Lecture): LectureDraft => ({
  key: l?.id ?? crypto.randomUUID(),
  id: l?.id,
  title: l?.title ?? '',
  kind: l?.kind ?? 'video_lecture',
  url: l?.url ?? '',
  pdfUrl: l?.pdfUrl ?? '',
  pdfFileUrl: l?.pdfFileUrl ?? '',
})

const assessmentDraft = (a: Assessment | { title: string }): AssessmentDraft => ({
  key: 'id' in a ? a.id : crypto.randomUUID(),
  id: 'id' in a ? a.id : undefined,
  title: a.title,
  url: 'url' in a ? (a.url ?? '') : '',
  xp: 'xp' in a ? (a.xp?.toString() ?? '') : '',
})

const toDraft = (week: CourseWeek): Draft => ({
  title: week.title ?? '',
  xp: week.xp?.toString() ?? '',
  lectures: week.lectures.length > 0 ? week.lectures.map(lectureDraft) : [lectureDraft()],
  assessments: week.assessments.map(assessmentDraft),
})

const orNull = (value: string) => value.trim() || null
const xpOrNull = (value: string) => (value.trim() === '' ? null : Number(value))

const toInput = (d: Draft): WeekInput => ({
  title: d.title.trim(),
  xp: xpOrNull(d.xp),
  lectures: d.lectures.map((l) => ({
    id: l.id,
    title: orNull(l.title),
    kind: l.kind,
    url: orNull(l.url),
    pdfUrl: orNull(l.pdfUrl),
    pdfFileUrl: orNull(l.pdfFileUrl),
  })),
  assessments: d.assessments.map((a) => ({ id: a.id, title: a.title.trim(), url: orNull(a.url), xp: xpOrNull(a.xp) })),
})

const LINK_FIELDS = [
  { key: 'url', label: 'Lecture (LMS)', icon: Video, placeholder: 'https://lms.miva.university/mod/…' },
  { key: 'pdfUrl', label: 'LMS PDF page', icon: FileText, placeholder: 'https://lms.miva.university/mod/…' },
  { key: 'pdfFileUrl', label: 'PDF file', icon: FileDown, placeholder: 'https://…/lecture.pdf' },
] as const

const xpIsValid = (value: string) => {
  const n = xpOrNull(value)
  return n === null || (Number.isInteger(n) && n >= 0 && n <= MAX_XP)
}

const draftIsValid = (d: Draft) =>
  d.title.trim() !== '' &&
  xpIsValid(d.xp) &&
  // One lecture may go without a topic: the week's title is the topic.
  (d.lectures.length === 1 || d.lectures.every((l) => l.title.trim() !== '')) &&
  d.lectures.every((l) => LINK_FIELDS.every(({ key }) => isValidLink(l[key].trim()))) &&
  d.assessments.every((a) => a.title.trim() !== '' && isValidLink(a.url.trim()) && xpIsValid(a.xp))

type XpFieldProps = { label: string; value: string; fallback: number; onChange: (value: string) => void }

const XpField = ({ label, value, fallback, onChange }: XpFieldProps) => (
  <label className={fieldClass}>
    {label}
    <input
      type="number"
      min={0}
      max={MAX_XP}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={`${fallback} (class setting)`}
      aria-invalid={!xpIsValid(value)}
      className={controlClass}
    />
    <FieldError message={xpIsValid(value) ? null : `A whole number up to ${MAX_XP}.`} />
  </label>
)

const LectureFields = ({ value, onChange }: { value: LectureDraft; onChange: (next: LectureDraft) => void }) => (
  <div className="grid gap-2.5 md:grid-cols-[150px_repeat(3,minmax(0,1fr))]">
    <label className={fieldClass}>
      Kind
      <select value={value.kind} onChange={(e) => onChange({ ...value, kind: e.target.value as LectureKind })} className={controlClass}>
        {Object.entries(kindLabel).map(([kind, label]) => (
          <option key={kind} value={kind}>
            {label}
          </option>
        ))}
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
          <FieldError message={bad ? 'Use a full https:// link.' : null} />
        </label>
      )
    })}
  </div>
)

type WeekFormProps = {
  initial: Draft
  week: number
  /** The number the next assessment of this course would get. */
  nextAssessment: number
  defaults: XpSettings
  pending: boolean
  onSave: (input: WeekInput) => void
  onCancel: () => void
}

const WeekForm = ({ initial, week, nextAssessment, defaults, pending, onSave, onCancel }: WeekFormProps) => {
  const [draft, setDraft] = useState(initial)
  const [tried, setTried] = useState(false)
  const { lectures, assessments } = draft
  const setLecture = (next: LectureDraft) => setDraft({ ...draft, lectures: lectures.map((l) => (l.key === next.key ? next : l)) })
  const setAssessment = (next: AssessmentDraft) =>
    setDraft({ ...draft, assessments: assessments.map((a) => (a.key === next.key ? next : a)) })
  const topicMissing = (l: LectureDraft) => tried && lectures.length > 1 && !l.title.trim()

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (draftIsValid(draft)) onSave(toInput(draft))
      }}
      className="flex flex-col gap-4 border-t border-line p-3.5 lg:p-5"
    >
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px]">
        <label className={fieldClass}>
          Week title
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="e.g. Measures of dispersion"
            maxLength={200}
            aria-invalid={tried && !draft.title.trim()}
            className={controlClass}
            autoFocus
          />
          <FieldError message={tried && !draft.title.trim() ? 'Every week needs a title.' : null} />
        </label>
        <XpField label="XP for finishing it" value={draft.xp} fallback={defaults.weekXp} onChange={(xp) => setDraft({ ...draft, xp })} />
      </div>

      <ol className="flex flex-col gap-3">
        {lectures.map((lecture, i) => (
          <li key={lecture.key} className="rounded-2xl bg-paper p-3.5">
            <div className="mb-2.5 flex items-end gap-2">
              <label className={`${fieldClass} flex-1`}>
                Lecture {i + 1} topic{lectures.length === 1 ? ' (optional: the week title is used)' : ''}
                <input
                  value={lecture.title}
                  onChange={(e) => setLecture({ ...lecture, title: e.target.value })}
                  placeholder="e.g. Variance and standard deviation"
                  maxLength={300}
                  aria-invalid={topicMissing(lecture)}
                  className={controlClass}
                />
              </label>
              {lectures.length > 1 ? (
                <IconButton
                  label={`Remove lecture ${i + 1}`}
                  size={44}
                  onClick={() => setDraft({ ...draft, lectures: lectures.filter((l) => l.key !== lecture.key) })}
                >
                  <Trash2 size={16} />
                </IconButton>
              ) : null}
            </div>
            <LectureFields value={lecture} onChange={setLecture} />
          </li>
        ))}
      </ol>

      {assessments.map((a) => (
        <div key={a.key} className="rounded-2xl border border-dashed border-ink bg-hl-soft p-3.5">
          <div className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold">
            <ClipboardCheck size={16} /> <span className="flex-1">Assessment after week {week}</span>
            <IconButton
              label={`Remove ${a.title || 'assessment'}`}
              size={34}
              onClick={() => setDraft({ ...draft, assessments: assessments.filter((x) => x.key !== a.key) })}
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
          <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_200px]">
            <label className={fieldClass}>
              Name
              <input
                value={a.title}
                onChange={(e) => setAssessment({ ...a, title: e.target.value })}
                maxLength={160}
                aria-invalid={tried && !a.title.trim()}
                className={controlClass}
              />
            </label>
            <label className={fieldClass}>
              Quiz or assignment (LMS)
              <input
                type="url"
                inputMode="url"
                value={a.url}
                onChange={(e) => setAssessment({ ...a, url: e.target.value })}
                placeholder="https://lms.miva.university/mod/quiz/…"
                aria-invalid={!isValidLink(a.url.trim())}
                className={controlClass}
              />
              <FieldError message={isValidLink(a.url.trim()) ? null : 'Use a full https:// link.'} />
            </label>
            <XpField label="XP for doing it" value={a.xp} fallback={defaults.assessmentXp} onChange={(xp) => setAssessment({ ...a, xp })} />
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="soft"
          size="sm"
          disabled={lectures.length >= MAX_LECTURES}
          onClick={() => setDraft({ ...draft, lectures: [...lectures, lectureDraft()] })}
          className="disabled:opacity-40"
        >
          <Plus size={14} /> Add lecture
        </Button>
        <Button
          variant="soft"
          size="sm"
          disabled={assessments.length >= MAX_ASSESSMENTS}
          onClick={() =>
            setDraft({ ...draft, assessments: [...assessments, assessmentDraft({ title: `Assessment ${nextAssessment + assessments.length}` })] })
          }
          className="disabled:opacity-40"
        >
          <Plus size={14} /> Add assessment
        </Button>
        <span className="ml-auto flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending} className="disabled:opacity-60">
            {pending ? 'Saving…' : `Save week ${week}`}
          </Button>
        </span>
      </div>
      {tried && !draftIsValid(draft) ? (
        <p role="alert" className="text-[12px] font-medium text-behind">
          Fix the highlighted fields to save.
        </p>
      ) : null}
    </form>
  )
}

type WeekEditorProps = { classId: string; course: Course; week: CourseWeek; isCurrent: boolean; defaults: XpSettings }

/** One teaching week: a summary row that opens into its title, lectures, assessments, links and XP. */
export const WeekEditor = ({ classId, course, week, isCurrent, defaults }: WeekEditorProps) => {
  const n = week.week
  const [draft, setDraft] = useState<Draft | null>(null)
  const save = useAction(
    (input: WeekInput) => saveWeek(classId, course.id, n, input),
    (_course, input) => ({ title: `Week ${n} saved`, sub: `${shortCode(course.code)} · ${input.title}` }),
  )
  const unlinked = unlinkedIn(week)
  const before = course.weeks.filter((w) => w.week < n).reduce((sum, w) => sum + w.assessments.length, 0)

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
          {n}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate text-[15px] font-semibold', !week.title && 'font-medium italic text-ink-3')}>
            {week.title ?? 'No title yet'}
          </span>
          <span className="block truncate text-[12px] text-ink-2">
            {week.title ? `${plural(week.lectures.length, 'lecture')} · ${week.xp ?? defaults.weekXp} XP` : 'Students can’t tick it until it has a title'}
            {unlinked > 0 ? <span className="text-behind"> · {unlinked} without a link</span> : null}
            {isCurrent ? ' · this week' : ''}
          </span>
        </span>
        {draft ? (
          <IconButton label="Close week editor" size={36} onClick={() => setDraft(null)}>
            <ChevronDown size={18} className="rotate-180" />
          </IconButton>
        ) : (
          <Button variant="outline" size="sm" aria-label={`Edit week ${n}`} onClick={() => setDraft(toDraft(week))}>
            <Pencil size={13} /> Edit
          </Button>
        )}
      </div>

      {draft
        ? null
        : week.assessments.map((a) => (
            <div key={a.id} className="flex items-center gap-3 border-t border-dashed border-line px-3.5 py-3 lg:px-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ink text-hl">
                <ClipboardCheck size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{a.title}</span>
                <span className="block text-[12px] text-ink-2">
                  Assessment after week {n} · {a.xp ?? defaults.assessmentXp} XP
                  {a.url ? null : <span className="text-behind"> · no LMS link yet</span>}
                </span>
              </span>
            </div>
          ))}

      {draft ? (
        <WeekForm
          initial={draft}
          week={n}
          nextAssessment={before + 1}
          defaults={defaults}
          pending={save.isPending}
          onCancel={() => setDraft(null)}
          onSave={(input) => save.mutate(input, { onSuccess: () => setDraft(null) })}
        />
      ) : null}
    </li>
  )
}
