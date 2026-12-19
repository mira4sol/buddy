import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeft, CalendarRange, Globe, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { addDays, formatShortDay } from '#/lib/date'
import { plural } from '#/lib/labels'
import { adminQueries } from '#/hooks/admin/queries'
import { useAction } from '#/hooks/useAction'
import { useToday } from '#/hooks/useToday'
import {
  createAcademicCalendar,
  deleteAcademicCalendar,
  updateAcademicCalendar,
  updateUniversity,
} from '#/services/admin.service'
import { Button, buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ConfirmButton } from '#/components/ui/ConfirmButton'
import { FieldError } from '#/components/ui/FieldError'
import { Tag } from '#/components/ui/Tag'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import { AdminScreen } from './AdminScreen'
import { UniversityForm, universityMark } from './AdminUniversitiesPage'
import type { AcademicCalendar, AcademicCalendarInput, CalendarStatus } from '#/types/api'

const isValidSession = (session: string) =>
  /^\d{4}\/\d{4}$/.test(session) && Number(session.slice(5)) === Number(session.slice(0, 4)) + 1

const defaultName = (session: string, semester: number) =>
  `${session} ${semester === 1 ? 'First' : 'Second'} Semester`

/** Default end date: 13 weeks ahead (12 teaching weeks + 1 exam/wrap-up week). */
const estimateEnd = (startsOn: string, weeks: number) => (startsOn ? addDays(startsOn, (weeks + 1) * 7 - 1) : '')

const statusLabel: Record<CalendarStatus, string> = {
  current: 'Current',
  upcoming: 'Upcoming',
  past: 'Past',
}

const CalendarStatusTag = ({ status }: { status: CalendarStatus }) => (
  <Tag
    className={cn(
      status === 'current' && 'bg-hl text-ink',
      status === 'upcoming' && 'bg-ink text-hl',
      status === 'past' && 'bg-surface-2 text-ink-3',
    )}
  >
    {statusLabel[status]}
  </Tag>
)

type CalendarFormProps = {
  initial: AcademicCalendarInput
  submitLabel: string
  pending: boolean
  onSubmit: (input: AcademicCalendarInput) => void
  onCancel?: () => void
}

const CalendarForm = ({ initial, submitLabel, pending, onSubmit, onCancel }: CalendarFormProps) => {
  const [name, setName] = useState(initial.name)
  const [customName, setCustomName] = useState(initial.name !== defaultName(initial.session, initial.semester))
  const [semester, setSemester] = useState(initial.semester)
  const [session, setSession] = useState(initial.session)
  const [startsOn, setStartsOn] = useState(initial.startsOn)
  const [endsOn, setEndsOn] = useState(initial.endsOn)
  const [customEnd, setCustomEnd] = useState(initial.endsOn !== '' && initial.endsOn !== estimateEnd(initial.startsOn, initial.weeks))
  const [weeks, setWeeks] = useState(String(initial.weeks))
  const [tried, setTried] = useState(false)

  const weeksNum = Number(weeks)
  const cleanName = name.trim()
  const badName = tried && cleanName.length < 3
  const badSession = tried && !isValidSession(session)
  const badStart = tried && startsOn === ''
  const badEnd = tried && (endsOn === '' || (startsOn !== '' && endsOn <= startsOn))
  const badWeeks = tried && (!/^\d+$/.test(weeks) || weeksNum < 1 || weeksNum > 20)

  const updateMeta = (nextSession: string, nextSemester: number) => {
    setSession(nextSession)
    setSemester(nextSemester)
    if (!customName) setName(defaultName(nextSession, nextSemester))
  }

  const updateStart = (nextStart: string) => {
    setStartsOn(nextStart)
    if (!customEnd && nextStart) setEndsOn(estimateEnd(nextStart, Number.isFinite(weeksNum) && weeksNum >= 1 ? weeksNum : 12))
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (cleanName.length < 3 || !isValidSession(session) || startsOn === '' || endsOn === '' || endsOn <= startsOn) return
        if (!/^\d+$/.test(weeks) || weeksNum < 1 || weeksNum > 20) return
        onSubmit({ name: cleanName, semester, session, startsOn, endsOn, weeks: weeksNum })
      }}
    >
      <div className="grid gap-3 md:grid-cols-3">
        <label className={fieldClass}>
          Calendar name
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setCustomName(true)
            }}
            placeholder="2026/2027 Second Semester"
            maxLength={80}
            aria-invalid={badName}
            className={controlClass}
          />
          <FieldError message={badName ? 'Use 3 to 80 characters.' : null} />
        </label>
        <label className={fieldClass}>
          Semester
          <select value={semester} onChange={(e) => updateMeta(session, Number(e.target.value))} className={controlClass}>
            <option value={1}>First</option>
            <option value={2}>Second</option>
          </select>
        </label>
        <label className={fieldClass}>
          Session
          <input
            value={session}
            onChange={(e) => updateMeta(e.target.value.trim(), semester)}
            placeholder="2026/2027"
            aria-invalid={badSession}
            className={controlClass}
          />
          <FieldError message={badSession ? 'Write it like 2026/2027.' : null} />
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <label className={fieldClass}>
          Semester starts (Week 1)
          <input type="date" value={startsOn} onChange={(e) => updateStart(e.target.value)} aria-invalid={badStart} className={controlClass} />
          <FieldError message={badStart ? 'Pick a start date.' : null} />
        </label>
        <label className={fieldClass}>
          Semester ends
          <input
            type="date"
            value={endsOn}
            onChange={(e) => {
              setEndsOn(e.target.value)
              setCustomEnd(true)
            }}
            aria-invalid={badEnd}
            className={controlClass}
          />
          <FieldError message={badEnd ? 'End date must be after the start date.' : null} />
        </label>
        <label className={fieldClass}>
          Teaching weeks
          <input
            type="number"
            min={1}
            max={20}
            value={weeks}
            onChange={(e) => {
              setWeeks(e.target.value)
              const n = Number(e.target.value)
              if (!customEnd && startsOn && Number.isInteger(n) && n >= 1 && n <= 20) {
                setEndsOn(estimateEnd(startsOn, n))
              }
            }}
            aria-invalid={badWeeks}
            className={controlClass}
          />
          <FieldError message={badWeeks ? 'Use 1 to 20 weeks.' : null} />
        </label>
      </div>

      <span className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
        {onCancel ? (
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </span>
    </form>
  )
}

const CalendarRow = ({ universityId, calendar }: { universityId: string; calendar: AcademicCalendar }) => {
  const [editing, setEditing] = useState(false)
  const update = useAction(
    (input: AcademicCalendarInput) => updateAcademicCalendar(universityId, calendar.id, input),
    () => ({ title: 'Academic calendar updated', sub: 'Every class using this calendar now follows the new dates.' }),
  )
  const remove = useAction(
    () => deleteAcademicCalendar(universityId, calendar.id),
    () => ({ title: `${calendar.name} removed` }),
  )
  const inUse = (calendar.termsCount ?? 0) > 0

  if (editing) {
    return (
      <li className="py-4">
        <CalendarForm
          initial={{
            name: calendar.name,
            semester: calendar.semester,
            session: calendar.session,
            startsOn: calendar.startsOn,
            endsOn: calendar.endsOn,
            weeks: calendar.weeks,
          }}
          submitLabel="Save changes"
          pending={update.isPending}
          onCancel={() => setEditing(false)}
          onSubmit={(input) => update.mutate(input, { onSuccess: () => setEditing(false) })}
        />
      </li>
    )
  }

  return (
    <li className={cn('flex flex-wrap items-center gap-3 py-4', calendar.status === 'past' && 'opacity-70')}>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
          {calendar.name}
          <CalendarStatusTag status={calendar.status} />
        </span>
        <span className="mt-0.5 block text-[12px] text-ink-2">
          {calendar.session} · {calendar.semester === 1 ? 'First' : 'Second'} semester · {formatShortDay(calendar.startsOn)} –{' '}
          {formatShortDay(calendar.endsOn)} · {plural(calendar.weeks, 'week')} · {plural(calendar.termsCount ?? 0, 'class')}
        </span>
      </span>
      <span className="flex flex-wrap gap-2">
        <ConfirmButton
          question="Remove this calendar?"
          confirmLabel="Remove"
          disabled={inUse}
          title={inUse ? 'Used by at least one class semester' : `Remove ${calendar.name}`}
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
        >
          <Trash2 size={14} />
        </ConfirmButton>
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          <Pencil size={14} /> Edit
        </Button>
      </span>
    </li>
  )
}

export const AdminUniversityPage = ({ universityId }: { universityId: string }) => {
  const today = useToday()
  const { data: universities } = useSuspenseQuery(adminQueries.universities())
  const university = universities.find((u) => u.id === universityId)
  const [addingCalendar, setAddingCalendar] = useState(false)
  const [editingSettings, setEditingSettings] = useState(false)

  const saveSettings = useAction(
    (input: { name: string; emailDomain: string | null; strictDomain: boolean }) => updateUniversity(universityId, input),
    () => ({ title: 'University settings saved' }),
  )
  const addCalendar = useAction(
    (input: AcademicCalendarInput) => createAcademicCalendar(universityId, input),
    (cal) => ({ title: `${cal.name} added`, sub: 'Departments and classes can now pick this calendar.' }),
  )

  const back = (
    <Link to="/admin/universities" className={buttonClass({ variant: 'outline' })}>
      <ArrowLeft size={16} /> Universities
    </Link>
  )

  if (!university) {
    return (
      <AdminScreen title="University not found" actions={back}>
        <Card className="p-10 text-center text-[14px] text-ink-2">This university doesn’t exist any more.</Card>
      </AdminScreen>
    )
  }

  const latest = university.calendars.at(0)
  const year = latest ? Number(latest.session.slice(0, 4)) : Number(today.slice(0, 4))
  const nextSemester = latest ? (latest.semester === 1 ? 2 : 1) : 1
  const nextSession = latest && latest.semester === 2 ? `${year + 1}/${year + 2}` : `${year}/${year + 1}`
  const suggestedStart = latest ? addDays(latest.endsOn, 14) : today

  return (
    <AdminScreen title={university.name} actions={back}>
      <Card className="p-5">
        {editingSettings ? (
          <UniversityForm
            initial={{ name: university.name, emailDomain: university.emailDomain, strictDomain: university.strictDomain }}
            submitLabel="Save settings"
            pending={saveSettings.isPending}
            onCancel={() => setEditingSettings(false)}
            onSubmit={(input) => saveSettings.mutate(input, { onSuccess: () => setEditingSettings(false) })}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-[18px] font-bold text-hl">
              {universityMark(university.name)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[20px] font-semibold leading-6">{university.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-ink-2">
                {university.strictDomain && university.emailDomain ? (
                  <Tag tone="ink" className="gap-1 text-hl">
                    <Lock size={11} /> Strict domain · @{university.emailDomain}
                  </Tag>
                ) : (
                  <Tag className="gap-1">
                    <Globe size={11} /> {university.emailDomain ? `Open domain (@${university.emailDomain})` : 'Open domain'}
                  </Tag>
                )}
                <span>
                  {plural(university.schools, 'school')} · {plural(university.departments, 'department')} ·{' '}
                  {plural(university.classes, 'class')} · {plural(university.students, 'student')}
                </span>
              </div>
            </div>
            <Button size="sm" onClick={() => setEditingSettings(true)}>
              <Pencil size={14} /> Edit settings
            </Button>
          </div>
        )}
      </Card>

      <Card className="px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-hl">
            <CalendarRange size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-semibold">Academic calendars</h2>
            <p className="text-[12px] text-ink-2">
              Every school, department and class in {university.name} follows these semester date ranges. Only current and upcoming calendars can be selected when creating a new semester.
            </p>
          </div>
          {addingCalendar ? null : (
            <Button size="sm" onClick={() => setAddingCalendar(true)}>
              <Plus size={14} /> New calendar
            </Button>
          )}
        </div>

        {addingCalendar ? (
          <div className="mt-4 rounded-2xl bg-paper p-4">
            <CalendarForm
              initial={{
                name: defaultName(nextSession, nextSemester),
                semester: nextSemester,
                session: nextSession,
                startsOn: suggestedStart,
                endsOn: estimateEnd(suggestedStart, 12),
                weeks: 12,
              }}
              submitLabel="Add calendar"
              pending={addCalendar.isPending}
              onCancel={() => setAddingCalendar(false)}
              onSubmit={(input) => addCalendar.mutate(input, { onSuccess: () => setAddingCalendar(false) })}
            />
          </div>
        ) : null}

        {university.calendars.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-paper p-4 text-[13px] text-ink-2">
            No academic calendars yet. Add the first one so departments can create classes and semesters.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {university.calendars.map((cal) => (
              <CalendarRow key={cal.id} universityId={university.id} calendar={cal} />
            ))}
          </ul>
        )}
      </Card>
    </AdminScreen>
  )
}
