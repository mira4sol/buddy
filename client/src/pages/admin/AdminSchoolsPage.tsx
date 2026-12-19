import { Link } from '@tanstack/react-router'
import { ArrowRight, Building2, Network, Plus, Users, X } from 'lucide-react'
import { useState } from 'react'
import { adminUsers } from '#/lib/sample-admin'
import { useAcademicStore } from '#/store/useAcademicStore'
import { useToastStore } from '#/store/useToastStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { StatCard } from '#/components/ui/StatCard'
import { Tag } from '#/components/ui/Tag'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import { AdminScreen } from './AdminScreen'

/** "School of Computing" -> "CO"; "Allied Health Sciences" -> "AH". */
export const schoolMark = (name: string) =>
  name
    .replace(/^School of /i, '')
    .split(/\s+/)
    .filter((w) => !['and', 'of', '&'].includes(w.toLowerCase()))
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const AddSchoolCard = ({ onClose }: { onClose: () => void }) => {
  const schools = useAcademicStore((s) => s.schools)
  const addSchool = useAcademicStore((s) => s.addSchool)
  const show = useToastStore((s) => s.show)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-[17px] font-semibold">Add a school</h2>
          <p className="text-[12px] text-ink-2">Then open it to add its departments.</p>
        </div>
        <IconButton label="Close" size={34} onClick={onClose}>
          <X size={17} />
        </IconButton>
      </div>
      <form
        noValidate
        className="flex flex-col gap-3 sm:flex-row sm:items-start"
        onSubmit={(e) => {
          e.preventDefault()
          const clean = name.trim().replace(/\s+/g, ' ')
          if (clean.length < 3 || clean.length > 80) return setError('Use the school’s full name, e.g. School of Computing.')
          if (schools.some((s) => s.name.toLowerCase() === clean.toLowerCase())) return setError('That school already exists.')
          const school = addSchool(clean)
          show({ title: `${school.name} added`, sub: 'Open it to add departments.' })
          onClose()
        }}
      >
        <label className={`${fieldClass} flex-1`}>
          School name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="School of Computing"
            aria-invalid={error !== null}
            autoFocus
            className={controlClass}
          />
          {error ? <span className="font-medium text-behind">{error}</span> : null}
        </label>
        <button type="submit" className={buttonClass({ variant: 'ink', size: 'lg', className: 'sm:mt-[22px]' })}>
          Add school
        </button>
      </form>
    </Card>
  )
}

export const AdminSchoolsPage = () => {
  const schools = useAcademicStore((s) => s.schools)
  const departments = useAcademicStore((s) => s.departments)
  const [adding, setAdding] = useState(false)
  const studentsIn = (names: Array<string>) => adminUsers.filter((u) => names.includes(u.department)).length

  return (
    <AdminScreen
      title="Schools"
      actions={
        adding ? null : (
          <button type="button" onClick={() => setAdding(true)} className={buttonClass({ variant: 'ink' })}>
            <Plus size={16} /> Add school
          </button>
        )
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
        <StatCard icon={Building2} value={schools.length} caption="Schools" />
        <StatCard icon={Network} value={departments.length} caption="Departments (one class each)" />
        <StatCard
          icon={Users}
          value={studentsIn(departments.map((d) => d.name))}
          caption="Students in a department"
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {adding ? <AddSchoolCard onClose={() => setAdding(false)} /> : null}

      {schools.length === 0 ? (
        <Card className="p-10 text-center text-[14px] text-ink-2">No schools yet. Add the first one.</Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
          {schools.map((school) => {
            const depts = departments.filter((d) => d.schoolId === school.id)
            const students = studentsIn(depts.map((d) => d.name))
            return (
              <li key={school.id}>
                <Link
                  to="/admin/schools/$schoolId"
                  params={{ schoolId: school.id }}
                  className="flex h-full flex-col gap-4 rounded-[22px] bg-surface p-5 shadow-card transition hover:-translate-y-0.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-[15px] font-bold text-hl">
                      {schoolMark(school.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-semibold leading-5">{school.name}</span>
                      <span className="mt-0.5 block text-[12px] text-ink-2">
                        {depts.length} {depts.length === 1 ? 'department' : 'departments'} · {students} students
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {depts.slice(0, 4).map((d) => (
                      <Tag key={d.id}>{d.name}</Tag>
                    ))}
                    {depts.length > 4 ? <Tag>+{depts.length - 4} more</Tag> : null}
                    {depts.length === 0 ? <Tag className="bg-behind-soft text-behind">No departments yet</Tag> : null}
                  </div>
                  <span className="mt-auto flex items-center gap-1 text-[13px] font-semibold">
                    Manage departments <ArrowRight size={14} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </AdminScreen>
  )
}
