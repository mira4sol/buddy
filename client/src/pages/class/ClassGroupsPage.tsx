import { Link } from '@tanstack/react-router'
import { Check, Pencil, Plus, Trash2, UserX, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { initials } from '#/lib/initials'
import { adminUsers } from '#/lib/sample-admin'
import { me } from '#/lib/sample-data'
import { useMe } from '#/hooks/useMe'
import { groupsOf, useClassStore } from '#/store/useClassStore'
import { useToastStore } from '#/store/useToastStore'
import { Avatar } from '#/components/ui/Avatar'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { StatCard } from '#/components/ui/StatCard'
import { controlClass } from '#/components/ui/formStyles'
import type { AdminUser, StudyGroup } from '#/types/study'
import { ClassScreen, useActiveClass } from './ClassScreen'

const SHOWN = 5

const Faces = ({ users }: { users: Array<AdminUser> }) => (
  <span className="flex">
    {users.slice(0, SHOWN).map((u, i) => (
      <Avatar
        key={u.id}
        src={u.avatar}
        initials={initials(u.name)}
        size={28}
        ring="var(--color-surface)"
        className={i > 0 ? '-ml-2' : undefined}
      />
    ))}
  </span>
)

const GroupCard = ({ group, members }: { group: StudyGroup; members: Array<AdminUser> }) => {
  const renameGroup = useClassStore((s) => s.renameGroup)
  const deleteGroup = useClassStore((s) => s.deleteGroup)
  const show = useToastStore((s) => s.show)
  const [name, setName] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? members : members.slice(0, SHOWN)

  const save = () => {
    const next = name?.trim() ?? ''
    if (next.length >= 2 && next.length <= 40) renameGroup(group.id, next)
    setName(null)
  }

  return (
    <li className="flex flex-col gap-3 rounded-[22px] bg-surface p-4 shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-hl">
          <UsersRound size={19} />
        </span>
        {name === null ? (
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-semibold">{group.name}</span>
            <span className="block text-[12px] text-ink-2">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </span>
          </span>
        ) : (
          <form
            className="flex min-w-0 flex-1 gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <input
              aria-label="Group name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoFocus
              className={cn(controlClass, 'h-10')}
            />
            <IconButton label="Save name" size={40} type="submit">
              <Check size={16} />
            </IconButton>
          </form>
        )}
        {name === null ? (
          <span className="flex shrink-0 gap-1">
            <IconButton label={`Rename ${group.name}`} size={34} onClick={() => setName(group.name)}>
              <Pencil size={14} />
            </IconButton>
            <IconButton
              label={members.length ? `${group.name} has members, so it can't be deleted` : `Delete ${group.name}`}
              size={34}
              disabled={members.length > 0}
              onClick={() => {
                if (deleteGroup(group.id)) show({ title: `${group.name} deleted` })
              }}
            >
              <Trash2 size={14} />
            </IconButton>
          </span>
        ) : null}
      </div>
      {members.length === 0 ? (
        <p className="rounded-xl bg-paper px-3 py-2.5 text-[12px] text-ink-2">No one yet. Students pick it when they sign up.</p>
      ) : (
        <>
          <Faces users={members} />
          <ul className="flex flex-col divide-y divide-line">
            {shown.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2 py-1.5 text-[13px]">
                <span className="truncate">{u.name}</span>
                {u.role === 'course_rep' ? <span className="text-[11px] font-semibold text-ink-2">Rep</span> : null}
              </li>
            ))}
          </ul>
          {members.length > SHOWN ? (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="self-start text-[12px] font-semibold">
              {expanded ? 'Show less' : `Show all ${members.length}`}
            </button>
          ) : null}
        </>
      )}
    </li>
  )
}

export const ClassGroupsPage = () => {
  const department = useActiveClass()
  const { isAdmin } = useMe()
  const allGroups = useClassStore((s) => s.groups)
  const membership = useClassStore((s) => s.membership)
  const createGroup = useClassStore((s) => s.createGroup)
  const show = useToastStore((s) => s.show)
  const groups = groupsOf(allGroups, department)
  const students = adminUsers.filter((u) => u.department === department)
  const membersOf = (id: string) => students.filter((u) => membership[u.id] === id)
  const ungrouped = students.filter((u) => !groups.some((g) => g.id === membership[u.id]))

  const addGroup = () => {
    const names = new Set(groups.map((g) => g.name))
    let n = groups.length + 1
    while (names.has(`Study group ${n}`)) n += 1
    const group = createGroup(department, `Study group ${n}`, me.name)
    show({ title: `${group.name} created`, sub: 'New students can pick it when they sign up.' })
  }

  return (
    <ClassScreen
      title="Study groups"
      actions={
        <button type="button" onClick={addGroup} className={buttonClass({ variant: 'ink' })}>
          <Plus size={16} /> New group
        </button>
      }
    >
      <div className="grid grid-cols-3 gap-3 lg:gap-4">
        <StatCard icon={UsersRound} value={groups.length} caption="Groups" />
        <StatCard icon={Check} value={students.length - ungrouped.length} caption="Students in a group" />
        <StatCard icon={UserX} value={ungrouped.length} caption="Without a group" />
      </div>

      <p className="text-[13px] text-ink-2">
        Each study group is a team: its members read together, share a rank and play team matches. Students pick
        their group when they sign up.{' '}
        {isAdmin ? (
          <>
            To move or remove someone, use{' '}
            <Link to="/admin/users" className="font-semibold text-ink underline underline-offset-2">
              Admin → Users
            </Link>
            .
          </>
        ) : (
          'To move or remove someone, ask an admin.'
        )}
      </p>

      {groups.length === 0 ? (
        <Card className="p-10 text-center text-[14px] text-ink-2">
          {department} has no study groups yet. Create Study group 1 to get started.
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
          {groups.map((g) => (
            <GroupCard key={g.id} group={g} members={membersOf(g.id)} />
          ))}
        </ul>
      )}

      {ungrouped.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-[17px] font-semibold">Without a group</h2>
          <p className="mb-3 text-[12px] text-ink-2">Joined before groups existed, or were removed from one.</p>
          <ul className="flex flex-wrap gap-2">
            {ungrouped.map((u) => (
              <li key={u.id} className="flex items-center gap-2 rounded-full bg-paper py-1 pl-1 pr-3 text-[13px]">
                <Avatar src={u.avatar} initials={initials(u.name)} size={24} />
                {u.name}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </ClassScreen>
  )
}
