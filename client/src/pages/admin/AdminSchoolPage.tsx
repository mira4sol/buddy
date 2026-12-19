import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Check, Network, Pencil, Trash2, Users, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { adminUsers } from '#/lib/sample-admin'
import { useAcademicStore } from '#/store/useAcademicStore'
import { useCatalogStore } from '#/store/useCatalogStore'
import { useClassStore } from '#/store/useClassStore'
import { useToastStore } from '#/store/useToastStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { StatCard } from '#/components/ui/StatCard'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { DepartmentUnit } from '#/types/study'
import { AdminScreen } from './AdminScreen'
import { schoolMark } from './AdminSchoolsPage'

const AddDepartmentForm = ({ schoolId }: { schoolId: string }) => {
  const departments = useAcademicStore((s) => s.departments)
  const addDepartment = useAcademicStore((s) => s.addDepartment)
  const show = useToastStore((s) => s.show)
  const [name, setName] = useState('')
  const [programme, setProgramme] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const clean = name.trim().replace(/\s+/g, ' ')
  // The programme follows the name until the admin types their own.
  const degree = programme ?? (clean ? `BSc ${clean}` : '')

  return (
    <form
      noValidate
      className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-start"
      onSubmit={(e) => {
        e.preventDefault()
        if (clean.length < 2 || clean.length > 80) return setError('Give the department its name, e.g. Artificial Intelligence.')
        // Names identify classes across Quad, so they are unique everywhere, not just in this school.
        if (departments.some((d) => d.name.toLowerCase() === clean.toLowerCase())) {
          return setError('A department with that name already exists.')
        }
        if (degree.trim().length < 3) return setError('Add the programme students take.')
        const dept = addDepartment(schoolId, clean, degree.trim())
        show({ title: `${dept.name} added`, sub: 'Its class rep can now set up courses and groups.' })
        setName('')
        setProgramme(null)
        setError(null)
      }}
    >
      <label className={fieldClass}>
        Department
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Artificial Intelligence"
          aria-invalid={error !== null}
          className={controlClass}
        />
        {error ? <span className="font-medium text-behind">{error}</span> : null}
      </label>
      <label className={fieldClass}>
        Programme
        <input
          value={degree}
          onChange={(e) => setProgramme(e.target.value)}
          placeholder="BSc Artificial Intelligence"
          className={controlClass}
        />
      </label>
      <button type="submit" className={buttonClass({ variant: 'ink', size: 'lg', className: 'md:mt-[22px]' })}>
        Add department
      </button>
    </form>
  )
}

const DepartmentRow = ({ department }: { department: DepartmentUnit }) => {
  const setProgramme = useAcademicStore((s) => s.setProgramme)
  const removeDepartment = useAcademicStore((s) => s.removeDepartment)
  const setActiveClass = useClassStore((s) => s.setActiveClass)
  const groups = useClassStore((s) => s.groups.filter((g) => g.department === department.name).length)
  const courses = useCatalogStore((s) => s.catalog[department.name]?.length ?? 0)
  const show = useToastStore((s) => s.show)
  const navigate = useNavigate()
  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const students = adminUsers.filter((u) => u.department === department.name).length

  return (
    <li className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold">{department.name}</div>
        {editing === null ? (
          <div className="flex items-center gap-1.5 text-[12px] text-ink-2">
            {department.programme}
            <button type="button" aria-label={`Edit programme for ${department.name}`} onClick={() => setEditing(department.programme)}>
              <Pencil size={12} />
            </button>
          </div>
        ) : (
          <form
            className="mt-1 flex max-w-[360px] gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              if (editing.trim().length >= 3) setProgramme(department.id, editing.trim())
              setEditing(null)
            }}
          >
            <input
              aria-label="Programme"
              value={editing}
              onChange={(e) => setEditing(e.target.value)}
              autoFocus
              className={cn(controlClass, 'h-9 text-[13px]')}
            />
            <IconButton label="Save programme" size={36} type="submit">
              <Check size={15} />
            </IconButton>
          </form>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-ink-2">
        <span className="flex items-center gap-1">
          <Users size={13} /> {students} students
        </span>
        <span className="flex items-center gap-1">
          <UsersRound size={13} /> {groups} groups
        </span>
        <span>{courses} courses</span>
      </div>
      <div className="flex gap-2">
        {confirming ? (
          <>
            <button type="button" onClick={() => setConfirming(false)} className={buttonClass({ variant: 'outline', size: 'sm' })}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                removeDepartment(department.id)
                show({ title: `${department.name} removed` })
              }}
              className={buttonClass({ variant: 'behind', size: 'sm' })}
            >
              Remove
            </button>
          </>
        ) : (
          <>
            <IconButton
              label={students > 0 ? `${department.name} has students, so it can't be removed` : `Remove ${department.name}`}
              size={32}
              disabled={students > 0}
              onClick={() => setConfirming(true)}
            >
              <Trash2 size={14} />
            </IconButton>
            <button
              type="button"
              onClick={() => {
                setActiveClass(department.name)
                void navigate({ to: '/class' })
              }}
              className={buttonClass({ variant: 'outline', size: 'sm' })}
            >
              Open class <ArrowRight size={14} />
            </button>
          </>
        )}
      </div>
    </li>
  )
}

export const AdminSchoolPage = ({ schoolId }: { schoolId: string }) => {
  const school = useAcademicStore((s) => s.schools.find((x) => x.id === schoolId))
  const allDepartments = useAcademicStore((s) => s.departments)
  const renameSchool = useAcademicStore((s) => s.renameSchool)
  const removeSchool = useAcademicStore((s) => s.removeSchool)
  const show = useToastStore((s) => s.show)
  const navigate = useNavigate()
  const [name, setName] = useState<string | null>(null)

  const back = (
    <Link to="/admin/schools" className={buttonClass({ variant: 'outline' })}>
      <ArrowLeft size={16} /> Schools
    </Link>
  )
  if (!school) {
    return (
      <AdminScreen title="School not found" actions={back}>
        <Card className="p-10 text-center text-[14px] text-ink-2">This school doesn’t exist any more.</Card>
      </AdminScreen>
    )
  }

  const departments = allDepartments.filter((d) => d.schoolId === school.id)
  const students = adminUsers.filter((u) => departments.some((d) => d.name === u.department)).length

  return (
    <AdminScreen title={school.name} actions={back}>
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-[18px] font-bold text-hl">
          {schoolMark(school.name)}
        </span>
        {name === null ? (
          <div className="min-w-0 flex-1">
            <div className="text-[20px] font-semibold leading-6">{school.name}</div>
            <div className="text-[12px] text-ink-2">
              {departments.length} departments · {students} students
            </div>
          </div>
        ) : (
          <form
            className="flex min-w-0 flex-1 gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const clean = name.trim()
              if (clean.length >= 3) {
                renameSchool(school.id, clean)
                show({ title: 'School renamed', sub: clean })
              }
              setName(null)
            }}
          >
            <input aria-label="School name" value={name} onChange={(e) => setName(e.target.value)} autoFocus className={controlClass} />
            <button type="submit" className={buttonClass({ variant: 'ink', size: 'lg' })}>
              Save
            </button>
          </form>
        )}
        {name === null ? (
          <span className="flex gap-2">
            <button
              type="button"
              disabled={departments.length > 0}
              title={departments.length > 0 ? 'Remove its departments first' : undefined}
              onClick={() => {
                if (removeSchool(school.id)) {
                  show({ title: `${school.name} removed` })
                  void navigate({ to: '/admin/schools' })
                }
              }}
              className={buttonClass({ variant: 'outline', size: 'sm', className: 'disabled:opacity-40' })}
            >
              <Trash2 size={14} /> Remove
            </button>
            <button type="button" onClick={() => setName(school.name)} className={buttonClass({ variant: 'ink', size: 'sm' })}>
              <Pencil size={14} /> Rename
            </button>
          </span>
        ) : null}
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        <StatCard icon={Network} value={departments.length} caption="Departments" />
        <StatCard icon={Users} value={students} caption="Students" />
      </div>

      <Card className="p-5">
        <h2 className="text-[17px] font-semibold">Add a department</h2>
        <p className="mb-4 text-[12px] text-ink-2">
          Each department is one class: it gets its own courses, study groups and invite links.
        </p>
        <AddDepartmentForm schoolId={school.id} />
      </Card>

      <Card className="px-5 py-1">
        <h2 className="pt-4 text-[17px] font-semibold">Departments</h2>
        {departments.length === 0 ? (
          <p className="py-6 text-[13px] text-ink-2">No departments yet. Add the first one above.</p>
        ) : (
          <ul className="divide-y divide-line">
            {departments.map((d) => (
              <DepartmentRow key={d.id} department={d} />
            ))}
          </ul>
        )}
      </Card>
    </AdminScreen>
  )
}
