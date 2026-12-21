import { useSuspenseQueries } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, Check, Pencil, Plus, Trash2, UserX, UsersRound } from 'lucide-react'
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
import { MoveGroupSheet } from './MoveGroupSheet'
import type { Member, StudyGroup } from '#/types/api'

const SHOWN = 5

const WhatsAppLink = ({ name, whatsapp }: { name: string; whatsapp: string | null }) =>
  whatsapp ? (
    <a
      href={`https://wa.me/${whatsapp.replace(/^\+/, '')}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Message ${name} on WhatsApp`}
      title={`Message ${name} on WhatsApp`}
      className="inline-flex shrink-0 items-center justify-center rounded-md p-0.5 text-[#25D366] transition hover:bg-[#25D366]/10"
    >
      <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
        <path d="M12.031 2C6.508 2 2.016 6.492 2.016 12.015c0 1.766.462 3.49 1.34 5.012L2 22l5.107-1.339a9.98 9.98 0 0 0 4.924 1.298h.004c5.522 0 10.015-4.492 10.015-10.016A9.953 9.953 0 0 0 19.12 4.93 9.946 9.946 0 0 0 12.031 2Zm5.847 14.234c-.248.698-1.445 1.334-1.999 1.416-.513.076-1.163.108-1.878-.118-.434-.138-.99-.322-1.703-.63-2.997-1.294-4.954-4.316-5.104-4.516-.149-.2-1.219-1.622-1.219-3.094 0-1.472.771-2.196 1.045-2.495.274-.3.597-.374.796-.374.199 0 .398.002.573.01.184.01.43-.07.673.514.249.599.846 2.071.92 2.221.075.15.125.324.025.524-.1.199-.15.324-.299.499-.15.174-.315.39-.449.524-.15.149-.306.311-.131.611.174.3.775 1.279 1.664 2.071 1.143 1.019 2.106 1.335 2.405 1.485.299.15.473.125.647-.075.174-.199.747-.872.946-1.172.199-.299.398-.249.672-.15.274.1 1.743.822 2.042.972.299.15.498.224.573.349.074.125.074.723-.174 1.421Z" />
      </svg>
    </a>
  ) : null

type GroupCardProps = {
  classId: string
  group: StudyGroup
  members: Array<Member>
  canMove: boolean
  onMove: (member: Member) => void
}

const GroupCard = ({ classId, group, members, canMove, onMove }: GroupCardProps) => {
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
                <span className="flex min-w-0 items-center gap-1.5">
                  <WhatsAppLink name={m.name} whatsapp={m.whatsapp} />
                  <Link
                    to="/u/$userId"
                    params={{ userId: m.id }}
                    className="truncate font-medium transition hover:underline underline-offset-2"
                  >
                    {m.name}
                  </Link>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {m.role === 'student' ? null : <span className="text-[11px] font-semibold text-ink-2">{roleLabel[m.role]}</span>}
                  {canMove ? (
                    <button
                      type="button"
                      onClick={() => onMove(m)}
                      aria-label={`Move ${m.name} to another study group`}
                      title={`Move ${m.name} to another study group`}
                      className="inline-flex size-7 items-center justify-center rounded-lg text-ink-2 transition hover:bg-paper hover:text-ink"
                    >
                      <ArrowLeftRight size={14} />
                    </button>
                  ) : null}
                </span>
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
  const [moving, setMoving] = useState<Member | null>(null)
  const add = useAction(
    () => createGroup(classId),
    (group) => ({ title: `${group.name} created`, sub: 'New students can pick it when they sign up.' }),
  )
  const ungrouped = members.filter((m) => m.groupId === null)
  const canMove = groups.length > 1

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
        Each study group is a team: its members share a rank on the class board. Students pick their group when they finish setup; use
        the move button beside a member to reassign them if they joined the wrong one.
        {isAdmin ? (
          <>
            {' '}
            To remove someone from a group, use{' '}
            <Link to="/admin/users" className="font-semibold text-ink underline underline-offset-2">
              Admin → Users
            </Link>
            .
          </>
        ) : null}
      </p>

      {groups.length === 0 ? (
        <EmptyState icon={UsersRound} title="No study groups yet">
          Create Study group 1 to get started.
        </EmptyState>
      ) : (
        <ul className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
          {groups.map((g) => (
            <GroupCard
              key={g.id}
              classId={classId}
              group={g}
              members={members.filter((m) => m.groupId === g.id)}
              canMove={canMove}
              onMove={setMoving}
            />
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
                <WhatsAppLink name={m.name} whatsapp={m.whatsapp} />
                <Link
                  to="/u/$userId"
                  params={{ userId: m.id }}
                  className="font-medium transition hover:underline underline-offset-2"
                >
                  {m.name}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <MoveGroupSheet classId={classId} member={moving} groups={groups} onClose={() => setMoving(null)} />
    </ClassScreen>
  )
}
