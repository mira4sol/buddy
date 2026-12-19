import { useNavigate } from '@tanstack/react-router'
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { plural, termName } from '#/lib/labels'
import { useAction } from '#/hooks/useAction'
import { createClass, deleteClass, deleteDepartment, renameClass, updateDepartment } from '#/services/admin.service'
import { useConsoleStore } from '#/store/useConsoleStore'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ConfirmButton } from '#/components/ui/ConfirmButton'
import { FieldError } from '#/components/ui/FieldError'
import { TermFields, termAfter, termIsValid } from '#/components/ui/TermFields'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { AcademicCalendar, ClassSummary, DepartmentNode } from '#/types/api'

type DepartmentFormProps = {
  initial: { name: string; programme: string }
  submitLabel: string
  pending: boolean
  onSubmit: (input: { name: string; programme: string }) => void
  onCancel?: () => void
}

/** Name and programme, for a new department or an existing one. */
export const DepartmentForm = ({ initial, submitLabel, pending, onSubmit, onCancel }: DepartmentFormProps) => {
  const [name, setName] = useState(initial.name)
  const [programme, setProgramme] = useState<string | null>(initial.programme || null)
  const [tried, setTried] = useState(false)
  const clean = name.trim()
  // The programme follows the name until the admin types their own.
  const degree = (programme ?? (clean ? `BSc ${clean}` : '')).trim()
  return (
    <form
      noValidate
      className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-start"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (clean.length >= 2 && degree.length >= 3) onSubmit({ name: clean, programme: degree })
      }}
    >
      <label className={fieldClass}>
        Department
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Artificial Intelligence"
          maxLength={80}
          aria-invalid={tried && clean.length < 2}
          className={controlClass}
        />
        <FieldError message={tried && clean.length < 2 ? 'Give the department its name.' : null} />
      </label>
      <label className={fieldClass}>
        Programme
        <input
          value={programme ?? degree}
          onChange={(e) => setProgramme(e.target.value)}
          placeholder="BSc Artificial Intelligence"
          maxLength={120}
          aria-invalid={tried && degree.length < 3}
          className={controlClass}
        />
        <FieldError message={tried && degree.length < 3 ? 'Add the programme students take.' : null} />
      </label>
      <span className="flex gap-2 md:mt-[22px]">
        {onCancel ? (
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
      </span>
    </form>
  )
}

const AddClassForm = ({
  departmentId,
  calendars,
  onClose,
}: {
  departmentId: string
  calendars: Array<AcademicCalendar>
  onClose: () => void
}) => {
  const [name, setName] = useState('')
  const [term, setTerm] = useState(() => termAfter(null, calendars))
  const [tried, setTried] = useState(false)
  const add = useAction(createClass, (klass) => ({ title: `${klass.name} added`, sub: 'Open it to add courses, groups and an invite link' }))
  const clean = name.trim()
  return (
    <form
      noValidate
      className="flex flex-col gap-3 rounded-2xl bg-paper p-4"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (clean.length >= 2 && termIsValid(term)) add.mutate({ departmentId, name: clean, term }, { onSuccess: onClose })
      }}
    >
      <label className={fieldClass}>
        Class name
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="May 2026 cohort"
          maxLength={60}
          aria-invalid={tried && clean.length < 2}
          autoFocus
          className={controlClass}
        />
        <FieldError message={tried && clean.length < 2 ? 'Name the class, e.g. May 2026 cohort.' : null} />
      </label>
      <TermFields value={term} onChange={setTerm} calendars={calendars} tried={tried} />
      <span className="flex gap-2">
        <Button type="submit" disabled={add.isPending || calendars.length === 0}>
          {add.isPending ? 'Adding…' : 'Add class'}
        </Button>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
      </span>
    </form>
  )
}

const ClassRow = ({ klass }: { klass: ClassSummary }) => {
  const navigate = useNavigate()
  const openClass = useConsoleStore((s) => s.openClass)
  const [name, setName] = useState<string | null>(null)
  const rename = useAction(
    (next: string) => renameClass(klass.id, next),
    () => ({ title: 'Class renamed' }),
  )
  const remove = useAction(
    () => deleteClass(klass.id),
    () => ({ title: `${klass.name} removed` }),
  )
  if (name !== null) {
    return (
      <li className="py-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            rename.mutate(name.trim(), { onSuccess: () => setName(null) })
          }}
        >
          <input aria-label="Class name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus className={controlClass} />
          <Button type="submit" size="lg" disabled={rename.isPending || name.trim().length < 2} className="disabled:opacity-40">
            Save
          </Button>
        </form>
      </li>
    )
  }
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold">{klass.name}</span>
        <span className="block text-[12px] text-ink-2">
          {klass.level && klass.semester ? `${termName({ level: klass.level, semester: klass.semester })} · ${klass.session}` : 'No active semester'} ·{' '}
          {plural(klass.students, 'student')} · {plural(klass.groups, 'group')} · {plural(klass.courses, 'course')}
        </span>
      </span>
      <span className="flex flex-wrap gap-2">
        <ConfirmButton
          question="Remove this class?"
          confirmLabel="Remove"
          disabled={klass.students > 0}
          title={klass.students > 0 ? `${klass.name} has students, so it can't be removed` : `Remove ${klass.name}`}
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
        >
          <Trash2 size={14} />
        </ConfirmButton>
        <Button variant="outline" size="sm" aria-label={`Rename ${klass.name}`} onClick={() => setName(klass.name)}>
          <Pencil size={14} />
        </Button>
        <Button
          size="sm"
          onClick={() => {
            openClass(klass.id)
            void navigate({ to: '/class' })
          }}
        >
          Open class <ArrowRight size={14} />
        </Button>
      </span>
    </li>
  )
}

/** A department with its classes: several can run side by side at different levels. */
export const DepartmentCard = ({ department, calendars }: { department: DepartmentNode; calendars: Array<AcademicCalendar> }) => {
  const [mode, setMode] = useState<'view' | 'edit' | 'add'>('view')
  const update = useAction(
    (input: { name: string; programme: string }) => updateDepartment(department.id, input),
    () => ({ title: 'Department saved' }),
  )
  const remove = useAction(
    () => deleteDepartment(department.id),
    () => ({ title: `${department.name} removed` }),
  )
  const close = () => setMode('view')
  return (
    <Card className="flex flex-col gap-3 p-5">
      {mode === 'edit' ? (
        <DepartmentForm
          initial={department}
          submitLabel="Save"
          pending={update.isPending}
          onCancel={close}
          onSubmit={(input) => update.mutate(input, { onSuccess: close })}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[17px] font-semibold">{department.name}</h3>
            <p className="text-[12px] text-ink-2">{department.programme}</p>
          </div>
          <span className="flex flex-wrap gap-2">
            <ConfirmButton
              question="Remove this department?"
              confirmLabel="Remove"
              disabled={department.classes.length > 0}
              title={department.classes.length > 0 ? 'Remove its classes first' : `Remove ${department.name}`}
              pending={remove.isPending}
              onConfirm={() => remove.mutate()}
            >
              <Trash2 size={14} />
            </ConfirmButton>
            <Button variant="outline" size="sm" onClick={() => setMode('edit')}>
              <Pencil size={14} /> Edit
            </Button>
            <Button variant="outline" size="sm" onClick={() => setMode('add')}>
              <Plus size={14} /> Add class
            </Button>
          </span>
        </div>
      )}
      {mode === 'add' ? <AddClassForm departmentId={department.id} calendars={calendars} onClose={close} /> : null}
      {department.classes.length === 0 ? (
        <p className="rounded-xl bg-paper px-3 py-2.5 text-[12px] text-ink-2">No classes yet. Add one to invite its students.</p>
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {department.classes.map((klass) => (
            <ClassRow key={klass.id} klass={klass} />
          ))}
        </ul>
      )}
    </Card>
  )
}
