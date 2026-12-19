import { useSuspenseQuery } from '@tanstack/react-query'
import { Library } from 'lucide-react'
import { adminQueries } from '#/hooks/admin/queries'
import { classQueries } from '#/hooks/classes/queries'
import { useMe } from '#/hooks/me/useMe'
import { useConsoleStore } from '#/store/useConsoleStore'
import { ConsoleScreen } from '#/components/layout/ConsoleScreen'
import type React from 'react'

type ClassScreenProps = { title: string; actions?: React.ReactNode; children: React.ReactNode }

/** The class the console is working on (admins pick any) and what this person may do in it. */
export const useActiveClass = () => {
  const me = useMe()
  const picked = useConsoleStore((s) => s.classId)
  const classId = (me.isAdmin ? picked : null) ?? me.class?.id
  if (!classId) throw new Error('The class console needs a class')
  const { data } = useSuspenseQuery(classQueries.detail(classId))
  return {
    ...data,
    /** Reps and admins appoint moderators and change the semester; moderators do the rest. */
    canLead: me.isAdmin || me.class?.role === 'rep',
    isAdmin: me.isAdmin,
  }
}

const ClassSelect = ({ classId }: { classId: string }) => {
  const openClass = useConsoleStore((s) => s.openClass)
  const { data: schools } = useSuspenseQuery(adminQueries.academic())
  return (
    <label className="flex h-10 items-center gap-2 rounded-full bg-surface pl-4 pr-2 text-[12px] font-semibold text-ink-2 shadow-card">
      Class
      <select
        value={classId}
        onChange={(e) => openClass(e.target.value)}
        className="h-8 max-w-[240px] rounded-full bg-paper px-2 text-[13px] text-ink outline-none"
      >
        {schools.flatMap((s) =>
          s.departments
            .filter((d) => d.classes.length > 0)
            .map((d) => (
              <optgroup key={d.id} label={d.name}>
                {d.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {d.name} · {c.name}
                  </option>
                ))}
              </optgroup>
            )),
        )}
      </select>
    </label>
  )
}

/** Admins switch class here; everyone else just sees which class this is. */
const ClassSwitcher = () => {
  const active = useActiveClass()
  return active.isAdmin ? (
    <ClassSelect classId={active.id} />
  ) : (
    <span className="rounded-full bg-surface px-3.5 py-2 text-[13px] font-semibold shadow-card">
      {active.department} · {active.name}
    </span>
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
