import { UserMinus } from 'lucide-react'
import { useState } from 'react'
import { initials } from '#/lib/initials'
import { groupsOf, memberCounts, useClassStore } from '#/store/useClassStore'
import { useToastStore } from '#/store/useToastStore'
import { Avatar } from '#/components/ui/Avatar'
import { BottomSheet } from '#/components/ui/BottomSheet'
import { buttonClass } from '#/components/ui/Button'
import { cn } from '#/lib/cn'
import type { AdminUser } from '#/types/study'

type MemberGroupSheetProps = {
  user: AdminUser | null
  onClose: () => void
}

/** Admin action: move a student to another study group in their class, or out of any group. */
export const MemberGroupSheet = ({ user, onClose }: MemberGroupSheetProps) => (
  <BottomSheet open={user !== null} onClose={onClose} title="Study group">
    {user ? <Body key={user.id} user={user} onClose={onClose} /> : null}
  </BottomSheet>
)

const Body = ({ user, onClose }: { user: AdminUser; onClose: () => void }) => {
  const allGroups = useClassStore((s) => s.groups)
  const membership = useClassStore((s) => s.membership)
  const assign = useClassStore((s) => s.assign)
  const unassign = useClassStore((s) => s.unassign)
  const show = useToastStore((s) => s.show)
  const groups = groupsOf(allGroups, user.department)
  const counts = memberCounts(membership)
  const current = membership[user.id] ?? null
  const [picked, setPicked] = useState<string | null>(current)
  const groupName = (id: string | null) => groups.find((g) => g.id === id)?.name

  const move = () => {
    if (!picked || picked === current) return
    assign(user.id, picked)
    show({ title: `${user.name} moved`, sub: `${groupName(current) ?? 'No group'} → ${groupName(picked)}` })
    onClose()
  }
  const remove = () => {
    unassign(user.id)
    show({ title: `${user.name} removed from ${groupName(current)}`, sub: 'They stay in the class without a group.' })
    onClose()
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
        <Avatar src={user.avatar} initials={initials(user.name)} size={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold">{user.name}</span>
          <span className="block truncate text-[12px] text-ink-2">
            {user.department} · {groupName(current) ?? 'No group'}
          </span>
        </span>
      </div>

      {groups.length === 0 ? (
        <p className="rounded-2xl bg-surface p-4 text-[13px] text-ink-2">
          {user.department} has no study groups yet. A class rep or manager creates them in the Class console.
        </p>
      ) : (
        <fieldset>
          <legend className="mb-2 text-[12px] font-semibold text-ink-2">Move to</legend>
          <div className="grid grid-cols-2 gap-2">
            {groups.map((g) => (
              <label
                key={g.id}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-2 rounded-xl border bg-surface px-3 py-2.5 text-[13px]',
                  picked === g.id ? 'border-ink ring-1 ring-ink' : 'border-line',
                  'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink',
                )}
              >
                <input type="radio" name="move-group" className="sr-only" checked={picked === g.id} onChange={() => setPicked(g.id)} />
                <span className="truncate font-semibold">{g.name}</span>
                <span className="shrink-0 text-[11px] text-ink-3">{g.id === current ? 'Now' : (counts[g.id] ?? 0)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex gap-2">
        {current ? (
          <button type="button" onClick={remove} className={buttonClass({ variant: 'behind', size: 'lg' })}>
            <UserMinus size={16} /> Remove from group
          </button>
        ) : null}
        <button
          type="button"
          onClick={move}
          disabled={!picked || picked === current}
          className={buttonClass({ variant: 'ink', size: 'lg', className: 'flex-1 disabled:opacity-40' })}
        >
          {current ? 'Move' : 'Add to group'}
        </button>
      </div>
    </div>
  )
}
