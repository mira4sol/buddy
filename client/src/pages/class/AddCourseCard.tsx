import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { plural } from '#/lib/labels'
import { useAction } from '#/hooks/useAction'
import { createCourse } from '#/services/classes.service'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { FieldError } from '#/components/ui/FieldError'
import { IconButton } from '#/components/ui/IconButton'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { CourseInfo } from '#/types/api'

type CourseFormProps = {
  initial: CourseInfo
  submitLabel: string
  pending: boolean
  onSubmit: (info: CourseInfo) => void
  onCancel?: () => void
}

type Errors = Partial<Record<'code' | 'title', string>>

const check = (info: CourseInfo): Errors => ({
  ...(/^(MIVA-)?[A-Z]{2,5} ?\d{3}[A-Z]?$/.test(info.code) ? {} : { code: 'Use a course code like MTH 102.' }),
  ...(info.title.length >= 3 ? {} : { title: 'Give the course its full title.' }),
})

/** Code, title, units and core/elective: used to add a course and to edit one. */
export const CourseForm = ({ initial, submitLabel, pending, onSubmit, onCancel }: CourseFormProps) => {
  const [info, setInfo] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const set = <TKey extends keyof CourseInfo>(key: TKey, value: CourseInfo[TKey]) => setInfo((i) => ({ ...i, [key]: value }))

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const clean = { ...info, code: info.code.trim().toUpperCase(), title: info.title.trim() }
        const found = check(clean)
        setErrors(found)
        if (Object.keys(found).length === 0) onSubmit(clean)
      }}
      className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]"
    >
      <label className={fieldClass}>
        Code
        <input
          value={info.code}
          onChange={(e) => set('code', e.target.value)}
          placeholder="MTH 102"
          maxLength={20}
          aria-invalid={Boolean(errors.code)}
          className={controlClass}
        />
        <FieldError message={errors.code} />
      </label>
      <label className={fieldClass}>
        Title
        <input
          value={info.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="Elementary Mathematics II"
          maxLength={160}
          aria-invalid={Boolean(errors.title)}
          className={controlClass}
        />
        <FieldError message={errors.title} />
      </label>
      <label className={fieldClass}>
        Units
        <select value={info.units} onChange={(e) => set('units', Number(e.target.value))} className={controlClass}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {plural(n, 'unit')}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-2">
        <label className={`${fieldClass} flex-1`}>
          Type
          <select value={info.kind} onChange={(e) => set('kind', e.target.value as CourseInfo['kind'])} className={controlClass}>
            <option value="CORE">Core</option>
            <option value="ELECTIVE">Elective</option>
          </select>
        </label>
        {onCancel ? (
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" size="lg" disabled={pending} className="disabled:opacity-60">
          {pending ? 'Saving…' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

type AddCourseCardProps = { classId: string; weeks: number; onClose: () => void }

/** The "Add course" panel on the class courses page. */
export const AddCourseCard = ({ classId, weeks, onClose }: AddCourseCardProps) => {
  const add = useAction(
    (info: CourseInfo) => createCourse(classId, info),
    (course) => ({ title: `${course.code} added`, sub: `${weeks} weeks to fill in` }),
  )
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-hl">
            <Plus size={19} />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold">Add a course</h2>
            <p className="text-[12px] text-ink-2">Weeks 1 to {weeks} are made for you. Add each week’s title and lectures next.</p>
          </div>
        </div>
        <IconButton label="Close" size={34} onClick={onClose}>
          <X size={17} />
        </IconButton>
      </div>
      <CourseForm
        initial={{ code: '', title: '', units: 2, kind: 'CORE' }}
        submitLabel="Add course"
        pending={add.isPending}
        onSubmit={(info) => add.mutate(info, { onSuccess: onClose })}
      />
    </Card>
  )
}
