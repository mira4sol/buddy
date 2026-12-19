import { useSuspenseQuery } from '@tanstack/react-query'
import { CalendarRange, Pencil, Plus, Zap } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatShortDay } from '#/lib/date'
import { plural, termName } from '#/lib/labels'
import { MAX_XP } from '#/lib/xp'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { activateTerm, createTerm, updateTerm, updateXp } from '#/services/classes.service'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ConfirmButton } from '#/components/ui/ConfirmButton'
import { Tag } from '#/components/ui/Tag'
import { TermFields, termAfter, termIsValid } from '#/components/ui/TermFields'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import { ClassScreen, useActiveClass } from './ClassScreen'
import type { AcademicCalendar, ClassTerm, TermInput, XpSettings } from '#/types/api'

const xpFields = [
  { key: 'weekXp', label: 'Finishing a week', hint: 'All of a course’s lectures for the week' },
  { key: 'assessmentXp', label: 'Doing an assessment', hint: 'Usually worth more than a week' },
  { key: 'dailyLoginXp', label: 'Opening Buddy', hint: 'Once a day' },
] as const satisfies ReadonlyArray<{ key: keyof XpSettings; label: string; hint: string }>

const XpCard = ({ classId, settings }: { classId: string; settings: XpSettings }) => {
  const { weekXp, assessmentXp, dailyLoginXp } = settings
  const [values, setValues] = useState({
    weekXp: String(weekXp),
    assessmentXp: String(assessmentXp),
    dailyLoginXp: String(dailyLoginXp),
  })
  const save = useAction(
    (input: XpSettings) => updateXp(classId, input),
    () => ({ title: 'XP settings saved', sub: 'New XP uses these values' }),
  )
  const isValid = (v: string) => /^\d+$/.test(v) && Number(v) <= MAX_XP
  const allValid = xpFields.every(({ key }) => isValid(values[key]))
  const changed = xpFields.some(({ key }) => Number(values[key]) !== settings[key])
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-hl">
          <Zap size={19} fill="var(--color-ink)" />
        </span>
        <div>
          <h2 className="text-[17px] font-semibold">XP</h2>
          <p className="text-[12px] text-ink-2">What each thing is worth. A week or assessment can have its own value in the course editor.</p>
        </div>
      </div>
      <form
        noValidate
        className="grid items-start gap-3 md:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!allValid) return
          save.mutate({
            weekXp: Number(values.weekXp),
            assessmentXp: Number(values.assessmentXp),
            dailyLoginXp: Number(values.dailyLoginXp),
          })
        }}
      >
        {xpFields.map(({ key, label, hint }) => (
          <label key={key} className={fieldClass}>
            {label}
            <input
              type="number"
              min={0}
              max={MAX_XP}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
              aria-invalid={!isValid(values[key])}
              className={controlClass}
            />
            <span className={cn('font-normal', isValid(values[key]) ? 'text-ink-3' : 'text-behind')}>
              {isValid(values[key]) ? hint : `A whole number from 0 to ${MAX_XP}.`}
            </span>
          </label>
        ))}
        <Button type="submit" size="lg" disabled={!allValid || !changed || save.isPending} className="justify-self-start disabled:opacity-40">
          {save.isPending ? 'Saving…' : 'Save XP'}
        </Button>
      </form>
    </Card>
  )
}

type TermFormProps = {
  initial: TermInput
  calendars: Array<AcademicCalendar>
  submitLabel: string
  pending: boolean
  onSubmit: (term: TermInput) => void
  onCancel: () => void
}

const TermForm = ({ initial, calendars, submitLabel, pending, onSubmit, onCancel }: TermFormProps) => {
  const [term, setTerm] = useState(initial)
  const [tried, setTried] = useState(false)
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (termIsValid(term)) onSubmit(term)
      }}
    >
      <TermFields value={term} onChange={setTerm} calendars={calendars} tried={tried} />
      <span className="flex gap-2">
        <Button type="submit" disabled={pending || calendars.length === 0} className="disabled:opacity-60">
          {pending ? 'Saving…' : submitLabel}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </span>
    </form>
  )
}

const TermRow = ({
  classId,
  term,
  calendars,
  canLead,
}: {
  classId: string
  term: ClassTerm
  calendars: Array<AcademicCalendar>
  canLead: boolean
}) => {
  const [editing, setEditing] = useState(false)
  const update = useAction(
    (input: TermInput) => updateTerm(classId, term.id, input),
    () => ({ title: 'Semester saved' }),
  )
  const activate = useAction(
    () => activateTerm(classId, term.id),
    () => ({ title: `${termName(term)} is now active`, sub: 'Everyone in the class sees its courses' }),
  )
  const { level, calendarId, session, startsOn, endsOn } = term
  // Keep the term's own calendar selectable when editing an older term, alongside current & upcoming ones.
  const editCalendars = calendars.some((c) => c.id === calendarId)
    ? calendars
    : [
        {
          id: calendarId,
          name: term.calendarName,
          semester: term.semester,
          session,
          startsOn,
          endsOn,
          weeks: term.weeks,
          status: term.status,
        },
        ...calendars,
      ]
  if (editing) {
    return (
      <li className="py-4">
        <TermForm
          initial={{ level, calendarId }}
          calendars={editCalendars}
          submitLabel="Save"
          pending={update.isPending}
          onCancel={() => setEditing(false)}
          onSubmit={(input) => update.mutate(input, { onSuccess: () => setEditing(false) })}
        />
      </li>
    )
  }
  const activePhase = term.isActive
    ? term.currentWeek > 0
      ? ` · week ${term.currentWeek} of ${term.weeks}`
      : ` · starts ${formatShortDay(startsOn)}`
    : ''
  return (
    <li className="flex flex-wrap items-center gap-3 py-4">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[15px] font-semibold">
          {termName(term)} {term.isActive ? <Tag className="bg-hl text-ink">Active</Tag> : null}
        </span>
        <span className="block text-[12px] text-ink-2">
          {session} · {formatShortDay(startsOn)} – {formatShortDay(endsOn)} · {plural(term.courses, 'course')}
          {activePhase}
        </span>
      </span>
      {canLead ? (
        <span className="flex flex-wrap gap-2">
          {term.isActive ? null : (
            <ConfirmButton question="Switch the whole class to it?" confirmLabel="Set active" pending={activate.isPending} onConfirm={() => activate.mutate()}>
              Set active
            </ConfirmButton>
          )}
          <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Edit
          </Button>
        </span>
      ) : null}
    </li>
  )
}

const TermsCard = ({ classId, canLead }: { classId: string; canLead: boolean }) => {
  const { data: terms } = useSuspenseQuery(classQueries.terms(classId))
  const { data: calendars } = useSuspenseQuery(classQueries.calendars(classId))
  const [adding, setAdding] = useState(false)
  const add = useAction(
    (input: TermInput) => createTerm(classId, input),
    (term) => ({ title: `${termName(term)} added`, sub: 'Set it active when the class moves to it' }),
  )
  const active = terms.find((t) => t.isActive) ?? null
  return (
    <Card className="px-5 py-2">
      <div className="flex items-center gap-3 pt-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-hl">
          <CalendarRange size={19} />
        </span>
        <div className="flex-1">
          <h2 className="text-[17px] font-semibold">Level and semester</h2>
          <p className="text-[12px] text-ink-2">
            {canLead
              ? 'Each semester follows a current or upcoming university academic calendar. The active one is what students see.'
              : 'Only the class rep or an admin can change these.'}
          </p>
        </div>
        {canLead && !adding ? (
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus size={14} /> New semester
          </Button>
        ) : null}
      </div>
      {adding ? (
        <div className="mt-4 rounded-2xl bg-paper p-4">
          <TermForm
            initial={termAfter(active, calendars)}
            calendars={calendars}
            submitLabel="Add semester"
            pending={add.isPending}
            onCancel={() => setAdding(false)}
            onSubmit={(input) => add.mutate(input, { onSuccess: () => setAdding(false) })}
          />
        </div>
      ) : null}
      <ul className="divide-y divide-line">
        {terms.map((term) => (
          <TermRow key={term.id} classId={classId} term={term} calendars={calendars} canLead={canLead} />
        ))}
      </ul>
    </Card>
  )
}

export const ClassSettingsPage = () => {
  const klass = useActiveClass()
  return (
    <ClassScreen title="Settings">
      <TermsCard classId={klass.id} canLead={klass.canLead} />
      <XpCard key={klass.id} classId={klass.id} settings={klass} />
    </ClassScreen>
  )
}
