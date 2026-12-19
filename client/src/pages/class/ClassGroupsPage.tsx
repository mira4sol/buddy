import { useSuspenseQueries } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Check, Pencil, Plus, Trash2, UserX, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { plural, roleLabel } from '#/lib/labels'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { createGroup, deleteGroup, renameGroup } from '#/services/classes.service'
import { Avatar } from '#/components/ui/Avatar'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { EmptyState } from '#/components/ui/EmptyState'
import { IconButton } from '#/components/ui/IconButton'
import { StatCard } from '#/components/ui/StatCard'
import { controlClass } from '#/components/ui/formStyles'
import { ClassScreen, useActiveClass } from './ClassScreen'
import type { Member, StudyGroup } from '#/types/api'

const SHOWN = 5

type GroupCardProps = { classId: string; group: StudyGroup; members: Array<Member> }

const GroupCard = ({ classId, group, members }: GroupCardProps) => {
  const rename = useAction(
    (name: string) => renameGroup(classId, group.id, name),
    (saved) => ({ title: 'Group renamed', sub: saved.name }),
  )
  const remove = useAction(
    () => deleteGroup(classId, group.id),
    () => ({ title: `${group.name} deleted` }),
  )
  const [name, setName] = useState<string | null>(null)
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? members : members.slice(0, SHOWN)

  return (
    <li className="flex flex-col gap-3 rounded-[22px] bg-surface p-4 shadow-card">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-hl">
          <UsersRound size={19} />
        </span>
        {name === null ? (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-semibold">{group.name}</span>
              <span className="block text-[12px] text-ink-2">{plural(members.length, 'member')}</span>
            </span>
            <span className="flex shrink-0 gap-1">
              <IconButton label={`Rename ${group.name}`} size={34} onClick={() => setName(group.name)}>
                <Pencil size={14} />
              </IconButton>
              <IconButton
                label={members.length ? `${group.name} has members, so it can't be deleted` : `Delete ${group.name}`}
                size={34}
                disabled={members.length > 0 || remove.isPending}
                onClick={() => remove.mutate()}
                className="disabled:opacity-40"
              >
                <Trash2 size={14} />
              </IconButton>
            </span>
          </>
        ) : (
          <form
            className="flex min-w-0 flex-1 gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              const next = name.trim()
              if (next === group.name) setName(null)
              else rename.mutate(next, { onSuccess: () => setName(null) })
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
            <IconButton label="Save name" size={40} type="submit" disabled={rename.isPending}>
              <Check size={16} />
            </IconButton>
          </form>
        )}
      </div>
      {members.length === 0 ? (
        <p className="rounded-xl bg-paper px-3 py-2.5 text-[12px] text-ink-2">No one yet. Students pick it when they sign up.</p>
      ) : (
        <>
          <AvatarStack people={members} max={SHOWN} size={28} ring="var(--color-surface)" />
          <ul className="flex flex-col divide-y divide-line">
            {shown.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 py-1.5 text-[13px]">
                <span className="truncate">{m.name}</span>
                {m.role === 'student' ? null : <span className="text-[11px] font-semibold text-ink-2">{roleLabel[m.role]}</span>}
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
  const { id: classId, isAdmin } = useActiveClass()
  const [{ data: groups }, { data: members }] = useSuspenseQueries({
    queries: [classQueries.groups(classId), classQueries.members(classId)],
  })
  const add = useAction(
    () => createGroup(classId),
    (group) => ({ title: `${group.name} created`, sub: 'New students can pick it when they sign up.' }),
  )
  const ungrouped = members.filter((m) => m.groupId === null)

  return (
    <ClassScreen
      title="Study groups"
      actions={
        <Button disabled={add.isPending} onClick={() => add.mutate()}>
          <Plus size={16} /> New group
        </Button>
      }
    >
      <div className="grid grid-cols-3 gap-3 lg:gap-4">
        <StatCard icon={UsersRound} value={groups.length} caption="Groups" />
        <StatCard icon={Check} value={members.length - ungrouped.length} caption="Students in a group" />
        <StatCard icon={UserX} value={ungrouped.length} caption="Without a group" />
      </div>

      <p className="text-[13px] text-ink-2">
        Each study group is a team: its members share a rank on the class board. Students pick their group when they sign up.{' '}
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
        <EmptyState icon={UsersRound} title="No study groups yet">
          Create Study group 1 to get started.
        </EmptyState>
      ) : (
        <ul className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
          {groups.map((g) => (
            <GroupCard key={g.id} classId={classId} group={g} members={members.filter((m) => m.groupId === g.id)} />
          ))}
        </ul>
      )}

      {ungrouped.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-[17px] font-semibold">Without a group</h2>
          <p className="mb-3 text-[12px] text-ink-2">Not finished setting up, or removed from a group.</p>
          <ul className="flex flex-wrap gap-2">
            {ungrouped.map((m) => (
              <li key={m.id} className="flex items-center gap-2 rounded-full bg-paper py-1 pl-1 pr-3 text-[13px]">
                <Avatar name={m.name} src={m.avatar} size={24} />
                {m.name}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </ClassScreen>
  )
}
