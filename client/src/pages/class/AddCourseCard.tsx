import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { term } from '#/lib/sample-courses'
import { useCatalogStore } from '#/store/useCatalogStore'
import { useToastStore } from '#/store/useToastStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { Course } from '#/types/study'
import type { CourseInfo } from '#/store/useCatalogStore'

type CourseFormProps = {
  initial: CourseInfo
  /** Codes already used in this class (the course's own code excluded). */
  takenCodes: Array<string>
  submitLabel: string
  onSubmit: (info: CourseInfo) => void
  onCancel?: () => void
}

type Errors = Partial<Record<'code' | 'title', string>>

const check = (info: CourseInfo, taken: Array<string>): Errors => {
  const errors: Errors = {}
  const code = info.code.trim().toUpperCase()
  if (!/^[A-Z-]+ ?\d{3}[A-Z]?$/.test(code.replace(/^MIVA-/, ''))) errors.code = 'Use a course code like MTH 102.'
  else if (taken.includes(code)) errors.code = 'This class already has that course.'
  if (info.title.trim().length < 3) errors.title = 'Give the course its full title.'
  return errors
}

/** Code, title, units and core/elective: used to add a course and to edit one. */
export const CourseForm = ({ initial, takenCodes, submitLabel, onSubmit, onCancel }: CourseFormProps) => {
  const [info, setInfo] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const set = <TKey extends keyof CourseInfo>(key: TKey, value: CourseInfo[TKey]) => setInfo((i) => ({ ...i, [key]: value }))

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const found = check(info, takenCodes)
        setErrors(found)
        if (Object.keys(found).length === 0) {
          onSubmit({ ...info, code: info.code.trim().toUpperCase(), title: info.title.trim() })
        }
      }}
      className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]"
    >
      <label className={fieldClass}>
        Code
        <input
          value={info.code}
          onChange={(e) => set('code', e.target.value)}
          placeholder="MTH 102"
          aria-invalid={Boolean(errors.code)}
          className={controlClass}
        />
        {errors.code ? <span className="font-medium text-behind">{errors.code}</span> : null}
      </label>
      <label className={fieldClass}>
        Title
        <input
          value={info.title}
          onChange={(e) => set('title', e.target.value)}
          placeholder="Elementary Mathematics II"
          aria-invalid={Boolean(errors.title)}
          className={controlClass}
        />
        {errors.title ? <span className="font-medium text-behind">{errors.title}</span> : null}
      </label>
      <label className={fieldClass}>
        Units
        <select value={info.units} onChange={(e) => set('units', Number(e.target.value))} className={controlClass}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'unit' : 'units'}
            </option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-2">
        <label className={`${fieldClass} flex-1`}>
          Type
          <select value={info.kind} onChange={(e) => set('kind', e.target.value as Course['kind'])} className={controlClass}>
            <option value="CORE">Core</option>
            <option value="ELECTIVE">Elective</option>
          </select>
        </label>
        {onCancel ? (
          <button type="button" onClick={onCancel} className={buttonClass({ variant: 'outline', size: 'lg' })}>
            Cancel
          </button>
        ) : null}
        <button type="submit" className={buttonClass({ variant: 'ink', size: 'lg' })}>
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

/** The "Add course" panel on the class courses page. */
export const AddCourseCard = ({ department, onClose }: { department: string; onClose: () => void }) => {
  const addCourse = useCatalogStore((s) => s.addCourse)
  const courses = useCatalogStore((s) => s.catalog[department])
  const show = useToastStore((s) => s.show)
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-hl">
            <Plus size={19} />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold">Add a course</h2>
            <p className="text-[12px] text-ink-2">
              It gets {term.weeks} empty weeks. Add each week’s title and lectures next.
            </p>
          </div>
        </div>
        <IconButton label="Close" size={34} onClick={onClose}>
          <X size={17} />
        </IconButton>
      </div>
      <CourseForm
        initial={{ code: '', title: '', units: 2, kind: 'CORE' }}
        takenCodes={(courses ?? []).map((c) => c.code)}
        submitLabel="Add course"
        onSubmit={(info) => {
          const course = addCourse(department, info)
          show({ title: `${course.code} added`, sub: `${department} · ${term.weeks} weeks to fill in` })
          onClose()
        }}
      />
    </Card>
  )
}
