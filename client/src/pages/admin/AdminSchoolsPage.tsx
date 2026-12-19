import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Building2, GraduationCap, Network, Plus, Users, X } from 'lucide-react'
import { useState } from 'react'
import { plural } from '#/lib/labels'
import { adminQueries } from '#/hooks/admin/queries'
import { useAction } from '#/hooks/useAction'
import { createSchool } from '#/services/admin.service'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { EmptyState } from '#/components/ui/EmptyState'
import { FieldError } from '#/components/ui/FieldError'
import { IconButton } from '#/components/ui/IconButton'
import { StatCard } from '#/components/ui/StatCard'
import { Tag } from '#/components/ui/Tag'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import { AdminScreen } from './AdminScreen'
import type { DepartmentNode, University } from '#/types/api'

/** "School of Computing" -> "CO"; "Allied Health Sciences" -> "AH". */
export const schoolMark = (name: string) => {
  const words = name
    .replace(/^School of /i, '')
    .split(/\s+/)
    .filter((w) => !['and', 'of', '&'].includes(w.toLowerCase()))
  return (words.length === 1 ? words[0].slice(0, 2) : words.map((w) => w[0]).join('').slice(0, 2)).toUpperCase()
}

export const studentsIn = (departments: Array<DepartmentNode>) =>
  departments.flatMap((d) => d.classes).reduce((sum, c) => sum + c.students, 0)

const AddSchoolCard = ({ universities, onClose }: { universities: Array<University>; onClose: () => void }) => {
  const [name, setName] = useState('')
  const [universityId, setUniversityId] = useState(universities.at(0)?.id ?? '')
  const [tried, setTried] = useState(false)
  const add = useAction(createSchool, (school) => ({ title: `${school.name} added`, sub: 'Open it to add departments.' }))
  const bad = tried && name.trim().length < 3
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-[17px] font-semibold">Add a school</h2>
          <p className="text-[12px] text-ink-2">Then open it to add its departments and classes.</p>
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
          setTried(true)
          if (name.trim().length >= 3) {
            add.mutate({ name: name.trim(), ...(universityId ? { universityId } : {}) }, { onSuccess: onClose })
          }
        }}
      >
        {universities.length > 1 ? (
          <label className={`${fieldClass} sm:w-[220px]`}>
            University
            <select value={universityId} onChange={(e) => setUniversityId(e.target.value)} className={controlClass}>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className={`${fieldClass} flex-1`}>
          School name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="School of Computing"
            maxLength={80}
            aria-invalid={bad}
            autoFocus
            className={controlClass}
          />
          <FieldError message={bad ? 'Use the school’s full name, e.g. School of Computing.' : null} />
        </label>
        <Button type="submit" size="lg" disabled={add.isPending} className="sm:mt-[22px]">
          {add.isPending ? 'Adding…' : 'Add school'}
        </Button>
      </form>
    </Card>
  )
}

export const AdminSchoolsPage = () => {
  const { data: schools } = useSuspenseQuery(adminQueries.academic())
  const { data: universities } = useSuspenseQuery(adminQueries.universities())
  const [adding, setAdding] = useState(false)
  const departments = schools.flatMap((s) => s.departments)

  return (
    <AdminScreen
      title="Schools"
      actions={
        adding ? null : (
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} /> Add school
          </Button>
        )
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={Building2} value={schools.length} caption="Schools" />
        <StatCard icon={Network} value={departments.length} caption="Departments" />
        <StatCard icon={GraduationCap} value={departments.reduce((sum, d) => sum + d.classes.length, 0)} caption="Classes" />
        <StatCard icon={Users} value={studentsIn(departments)} caption="Students in a class" />
      </div>

      {adding ? <AddSchoolCard universities={universities} onClose={() => setAdding(false)} /> : null}

      {schools.length === 0 ? (
        <EmptyState icon={Building2} title="No schools yet">
          Add the first one, then its departments and classes.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
          {schools.map((school) => (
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
                      {school.university} · {plural(school.departments.length, 'department')} · {plural(studentsIn(school.departments), 'student')}
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {school.departments.slice(0, 4).map((d) => (
                    <Tag key={d.id}>{d.name}</Tag>
                  ))}
                  {school.departments.length > 4 ? <Tag>+{school.departments.length - 4} more</Tag> : null}
                  {school.departments.length === 0 ? <Tag className="bg-behind-soft text-behind">No departments yet</Tag> : null}
                </div>
                <span className="mt-auto flex items-center gap-1 text-[13px] font-semibold">
                  Manage <ArrowRight size={14} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminScreen>
  )
}
