import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { plural } from '#/lib/labels'
import { adminQueries } from '#/hooks/admin/queries'
import { useAction } from '#/hooks/useAction'
import { createDepartment, deleteSchool, renameSchool } from '#/services/admin.service'
import { Button, buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ConfirmButton } from '#/components/ui/ConfirmButton'
import { controlClass } from '#/components/ui/formStyles'
import { AdminScreen } from './AdminScreen'
import { schoolMark, studentsIn } from './AdminSchoolsPage'
import { DepartmentCard, DepartmentForm } from './DepartmentCard'
import type { SchoolNode } from '#/types/api'

const SchoolHeader = ({ school }: { school: SchoolNode }) => {
  const navigate = useNavigate()
  const [name, setName] = useState<string | null>(null)
  const rename = useAction(
    (next: string) => renameSchool(school.id, next),
    () => ({ title: 'School renamed' }),
  )
  const remove = useAction(
    async () => {
      await deleteSchool(school.id)
      await navigate({ to: '/admin/schools' })
    },
    () => ({ title: `${school.name} removed` }),
  )
  if (name !== null) {
    return (
      <form
        className="flex min-w-0 flex-1 gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          rename.mutate(name.trim(), { onSuccess: () => setName(null) })
        }}
      >
        <input aria-label="School name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus className={controlClass} />
        <Button type="submit" size="lg" disabled={rename.isPending || name.trim().length < 3} className="disabled:opacity-40">
          Save
        </Button>
        <Button variant="outline" size="lg" onClick={() => setName(null)}>
          Cancel
        </Button>
      </form>
    )
  }
  return (
    <>
      <div className="min-w-0 flex-1">
        <div className="text-[20px] font-semibold leading-6">{school.name}</div>
        <div className="text-[12px] text-ink-2">
          {plural(school.departments.length, 'department')} · {plural(studentsIn(school.departments), 'student')}
        </div>
      </div>
      <span className="flex flex-wrap gap-2">
        <ConfirmButton
          question="Remove this school?"
          confirmLabel="Remove"
          disabled={school.departments.length > 0}
          title={school.departments.length > 0 ? 'Remove its departments first' : `Remove ${school.name}`}
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
        >
          <Trash2 size={14} /> Remove
        </ConfirmButton>
        <Button size="sm" onClick={() => setName(school.name)}>
          <Pencil size={14} /> Rename
        </Button>
      </span>
    </>
  )
}

export const AdminSchoolPage = ({ schoolId }: { schoolId: string }) => {
  const { data: schools } = useSuspenseQuery(adminQueries.academic())
  const { data: universities } = useSuspenseQuery(adminQueries.universities())
  const school = schools.find((s) => s.id === schoolId)
  const openCalendars = (universities.find((u) => u.id === school?.universityId)?.calendars ?? []).filter(
    (c) => c.status !== 'past',
  )
  // A new key empties the form after each department.
  const [added, setAdded] = useState(0)
  const add = useAction(createDepartment, (department) => ({ title: `${department.name} added`, sub: 'Add its first class next.' }))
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
  return (
    <AdminScreen title={school.name} actions={back}>
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-[18px] font-bold text-hl">
          {schoolMark(school.name)}
        </span>
        <SchoolHeader school={school} />
      </Card>

      <Card className="p-5">
        <h2 className="text-[17px] font-semibold">Add a department</h2>
        <p className="mb-4 text-[12px] text-ink-2">
          A department holds one or more classes. Each class has its own level, semester, courses, study groups and invite links.
        </p>
        <DepartmentForm
          key={added}
          initial={{ name: '', programme: '' }}
          submitLabel="Add department"
          pending={add.isPending}
          onSubmit={(input) => add.mutate({ ...input, schoolId: school.id }, { onSuccess: () => setAdded((n) => n + 1) })}
        />
      </Card>

      {school.departments.map((d) => (
        <DepartmentCard key={d.id} department={d} calendars={openCalendars} />
      ))}
    </AdminScreen>
  )
}
