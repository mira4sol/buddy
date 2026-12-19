import { Library } from 'lucide-react'
import { useMe } from '#/hooks/useMe'
import { useAcademicStore } from '#/store/useAcademicStore'
import { useClassStore } from '#/store/useClassStore'
import { ConsoleScreen } from '#/components/layout/ConsoleScreen'
import type React from 'react'

type ClassScreenProps = { title: string; actions?: React.ReactNode; children: React.ReactNode }

/** The class the console is working on: admins pick any; reps and managers get their own. */
export const useActiveClass = () => {
  const { isAdmin, department } = useMe()
  const active = useClassStore((s) => s.activeClass)
  return isAdmin ? active : department
}

/** Admins switch class here; everyone else just sees which class this is. */
const ClassSwitcher = () => {
  const { isAdmin } = useMe()
  const active = useActiveClass()
  const setActiveClass = useClassStore((s) => s.setActiveClass)
  const departments = useAcademicStore((s) => s.departments)
  const classes = departments.map((d) => d.name).sort()
  if (!isAdmin) {
    return <span className="rounded-full bg-surface px-3.5 py-2 text-[13px] font-semibold shadow-card">{active}</span>
  }
  return (
    <label className="flex h-10 items-center gap-2 rounded-full bg-surface pl-4 pr-2 text-[12px] font-semibold text-ink-2 shadow-card">
      Class
      <select
        value={active}
        onChange={(e) => setActiveClass(e.target.value)}
        className="h-8 rounded-full bg-paper px-2 text-[13px] text-ink outline-none"
      >
        {classes.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  )
}

export const ClassScreen = ({ title, actions, children }: ClassScreenProps) => (
  <ConsoleScreen
    eyebrow="Class console"
    icon={Library}
    title={title}
    actions={
      <span className="flex flex-wrap items-center gap-2">
        <ClassSwitcher />
        {actions}
      </span>
    }
  >
    {children}
  </ConsoleScreen>
)
