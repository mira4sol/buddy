import { ShieldCheck, UserCog, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { canAppointManagers } from '#/lib/access'
import { formatShortDay } from '#/lib/date'
import { initials } from '#/lib/initials'
import { adminUsers } from '#/lib/sample-admin'
import { me } from '#/lib/sample-data'
import { mePerson } from '#/hooks/useMe'
import { useClassStore } from '#/store/useClassStore'
import { useToastStore } from '#/store/useToastStore'
import { Avatar } from '#/components/ui/Avatar'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { Tag } from '#/components/ui/Tag'
import { controlClass } from '#/components/ui/formStyles'
import type { AdminUser } from '#/types/study'
import type React from 'react'
import { ClassScreen, useActiveClass } from './ClassScreen'

const PersonRow = ({ user, tag, action }: { user: AdminUser; tag: React.ReactNode; action?: React.ReactNode }) => (
  <li className="flex items-center gap-3 py-3">
    <Avatar src={user.avatar} initials={initials(user.name)} size={40} />
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-2">
        <span className="truncate text-[14px] font-semibold">{user.name}</span>
        {tag}
      </span>
      <span className="block truncate text-[12px] text-ink-2">{user.email}</span>
    </span>
    {action}
  </li>
)

export const ClassManagersPage = () => {
  const department = useActiveClass()
  const managers = useClassStore((s) => s.managers)
  const addManager = useClassStore((s) => s.addManager)
  const removeManager = useClassStore((s) => s.removeManager)
  const show = useToastStore((s) => s.show)
  const [pick, setPick] = useState('')
  const canAppoint = canAppointManagers(mePerson, department)

  const classmates = adminUsers.filter((u) => u.department === department)
  const reps = classmates.filter((u) => u.role === 'course_rep')
  const appointed = managers
    .filter((m) => m.department === department)
    .flatMap((m) => {
      const user = adminUsers.find((u) => u.id === m.userId)
      return user ? [{ manager: m, user }] : []
    })
  const candidates = classmates.filter(
    (u) => u.role === 'student' && !appointed.some((a) => a.user.id === u.id),
  )

  return (
    <ClassScreen title="Managers">
      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <Card className="px-5 py-2">
            <div className="flex items-center justify-between pt-3">
              <h2 className="text-[17px] font-semibold">Class reps</h2>
              <span className="text-[12px] text-ink-2">Set by an admin</span>
            </div>
            {reps.length === 0 ? (
              <p className="py-4 text-[13px] text-ink-2">No class rep yet. An admin gives someone the course rep role.</p>
            ) : (
              <ul className="divide-y divide-line">
                {reps.map((u) => (
                  <PersonRow key={u.id} user={u} tag={<Tag tone="ink">Rep</Tag>} />
                ))}
              </ul>
            )}
          </Card>

          <Card className="px-5 py-2">
            <div className="flex items-center justify-between pt-3">
              <h2 className="text-[17px] font-semibold">Course managers</h2>
              <span className="text-[12px] text-ink-2">{appointed.length} appointed</span>
            </div>
            {appointed.length === 0 ? (
              <p className="py-4 text-[13px] text-ink-2">No managers yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {appointed.map(({ manager, user }) => (
                  <PersonRow
                    key={user.id}
                    user={user}
                    tag={<Tag>Since {formatShortDay(manager.addedDay)}</Tag>}
                    action={
                      canAppoint ? (
                        <IconButton
                          label={`Remove ${user.name} as manager`}
                          size={36}
                          onClick={() => {
                            removeManager(department, user.id)
                            show({ title: `${user.name} is no longer a manager`, sub: department })
                          }}
                        >
                          <X size={16} />
                        </IconButton>
                      ) : null
                    }
                  />
                ))}
              </ul>
            )}
            {canAppoint ? (
              <form
                className="flex gap-2 border-t border-line py-4"
                onSubmit={(e) => {
                  e.preventDefault()
                  const user = candidates.find((u) => u.id === pick)
                  if (!user) return
                  addManager(department, user.id, me.name)
                  setPick('')
                  show({ title: `${user.name} can now manage ${department}`, sub: 'Courses, weeks and study groups' })
                }}
              >
                <select aria-label="Classmate to make a manager" value={pick} onChange={(e) => setPick(e.target.value)} className={controlClass}>
                  <option value="">Choose a classmate…</option>
                  {candidates.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
                <button type="submit" disabled={!pick} className={buttonClass({ variant: 'ink', size: 'lg', className: 'disabled:opacity-40' })}>
                  <UserPlus size={16} /> Add
                </button>
              </form>
            ) : null}
          </Card>
        </div>

        <Card className="flex flex-col gap-4 bg-ink p-5 text-white">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-hl text-ink">
            <UserCog size={20} />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold">Who runs {department}</h2>
            <p className="mt-1 text-[13px] leading-5 text-white/70">
              Reps and managers keep the class catalogue right: courses, each week’s title and lecture topics, the
              LMS links, and the study groups.
            </p>
          </div>
          <ul className="flex flex-col gap-2 text-[13px] text-white/80">
            <li className="flex gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-hl" /> Only admins and class reps add or remove
              managers.
            </li>
            <li className="flex gap-2">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-hl" /> Moving students between groups stays with
              admins.
            </li>
          </ul>
        </Card>
      </div>
    </ClassScreen>
  )
}
