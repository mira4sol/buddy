import { useState } from 'react'
import { cn } from '#/lib/cn'
import { useAction } from '#/hooks/useAction'
import { setMemberGroup } from '#/services/classes.service'
import { Avatar } from '#/components/ui/Avatar'
import { BottomSheet } from '#/components/ui/BottomSheet'
import { Button } from '#/components/ui/Button'
import type { Member, StudyGroup } from '#/types/api'

type MoveFormProps = {
  classId: string
  member: Member
  groups: Array<StudyGroup>
  onClose: () => void
}

const MoveForm = ({ classId, member, groups, onClose }: MoveFormProps) => {
  const [groupId, setGroupId] = useState(member.groupId ?? '')
  const move = useAction(
    (nextId: string) => setMemberGroup(classId, member.id, nextId),
    (_result, nextId) => ({
      title: `${member.name} moved`,
      sub: groups.find((g) => g.id === nextId)?.name,
    }),
  )

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!groupId || groupId === member.groupId) return
        move.mutate(groupId, { onSuccess: onClose })
      }}
    >
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
        <Avatar name={member.name} src={member.avatar} size={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{member.name}</span>
          <span className="block truncate text-[12px] text-ink-2">{member.groupName ?? member.email}</span>
        </span>
      </div>
      <fieldset>
        <legend className="mb-2 text-[12px] font-semibold text-ink-2">New study group</legend>
        <div className="grid max-h-[40dvh] grid-cols-2 gap-2 overflow-y-auto p-px">
          {groups.map((g) => (
            <label
              key={g.id}
              className={cn(
                'flex cursor-pointer items-center justify-between gap-2 rounded-xl border bg-surface px-3 py-2.5 text-[13px]',
                groupId === g.id ? 'border-ink ring-1 ring-ink' : 'border-line',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink',
              )}
            >
              <input type="radio" name="group" className="sr-only" checked={groupId === g.id} onChange={() => setGroupId(g.id)} />
              <span className="truncate font-semibold">{g.name}</span>
              <span className="shrink-0 text-[11px] text-ink-3">{g.id === member.groupId ? 'Now' : g.members}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button
        type="submit"
        size="lg"
        disabled={move.isPending || !groupId || groupId === member.groupId}
        className="disabled:opacity-40"
      >
        {move.isPending ? 'Moving…' : 'Move student'}
      </Button>
    </form>
  )
}

type MoveGroupSheetProps = {
  classId: string
  member: Member | null
  groups: Array<StudyGroup>
  onClose: () => void
}

/** Move a student who already has a group to another study group in the class. */
export const MoveGroupSheet = ({ classId, member, groups, onClose }: MoveGroupSheetProps) => (
  <BottomSheet open={member !== null} onClose={onClose} title="Move study group">
    {member ? <MoveForm key={member.id} classId={classId} member={member} groups={groups} onClose={onClose} /> : null}
  </BottomSheet>
)
