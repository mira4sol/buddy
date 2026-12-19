import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { dayKey } from '#/lib/date'
import { initialDepartments, initialSchools } from '#/lib/sample-admin'
import type { DepartmentUnit, SchoolUnit } from '#/types/study'

type AcademicState = {
  schools: Array<SchoolUnit>
  departments: Array<DepartmentUnit>
  addSchool: (name: string) => SchoolUnit
  renameSchool: (schoolId: string, name: string) => void
  /** Only a school with no departments can be removed. Returns false otherwise. */
  removeSchool: (schoolId: string) => boolean
  addDepartment: (schoolId: string, name: string, programme: string) => DepartmentUnit
  setProgramme: (departmentId: string, programme: string) => void
  removeDepartment: (departmentId: string) => void
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/^school of /, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const uniqueId = (base: string, taken: Array<{ id: string }>) => {
  const ids = new Set(taken.map((t) => t.id))
  let id = base || 'unit'
  for (let n = 2; ids.has(id); n += 1) id = `${base}-${n}`
  return id
}

/**
 * Schools and their departments, managed in the admin console. Kept in
 * localStorage for the sample session; the API replaces this.
 */
export const useAcademicStore = create<AcademicState>()(
  persist(
    (set, get) => ({
      schools: initialSchools,
      departments: initialDepartments,
      addSchool: (name) => {
        const school: SchoolUnit = { id: uniqueId(slug(name), get().schools), name, createdDay: dayKey(new Date()) }
        set((s) => ({ schools: [...s.schools, school] }))
        return school
      },
      renameSchool: (schoolId, name) =>
        set((s) => ({ schools: s.schools.map((x) => (x.id === schoolId ? { ...x, name } : x)) })),
      removeSchool: (schoolId) => {
        if (get().departments.some((d) => d.schoolId === schoolId)) return false
        set((s) => ({ schools: s.schools.filter((x) => x.id !== schoolId) }))
        return true
      },
      addDepartment: (schoolId, name, programme) => {
        const department: DepartmentUnit = {
          id: uniqueId(`${schoolId}-${slug(name)}`, get().departments),
          schoolId,
          name,
          programme,
          createdDay: dayKey(new Date()),
        }
        set((s) => ({ departments: [...s.departments, department] }))
        return department
      },
      setProgramme: (departmentId, programme) =>
        set((s) => ({ departments: s.departments.map((d) => (d.id === departmentId ? { ...d, programme } : d)) })),
      removeDepartment: (departmentId) =>
        set((s) => ({ departments: s.departments.filter((d) => d.id !== departmentId) })),
    }),
    { name: 'quad-sample-academic', storage: createJSONStorage(() => localStorage) },
  ),
)

/** School name by id, for the current list of schools. */
export const useSchoolName = () => {
  const schools = useAcademicStore((s) => s.schools)
  return (id: string) => schools.find((s) => s.id === id)?.name ?? 'Unknown school'
}
