import { useQuery } from '@tanstack/react-query'
import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { roleLabel } from '#/lib/labels'
import { formatWhatsapp } from '#/lib/whatsapp'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { setMemberGroup, setMemberRole } from '#/services/classes.service'
import { Avatar } from '#/components/ui/Avatar'
import { BottomSheet } from '#/components/ui/BottomSheet'
import { Button } from '#/components/ui/Button'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Skeleton } from '#/components/ui/Skeleton'
import type { AdminUser, ClassRole } from '#/types/api'

const roles = (['student', 'moderator', 'rep'] as const).map((value) => ({ value, label: roleLabel[value] }))

type Change = { role: ClassRole; groupId: string | null }
type Membership = Change & { classId: string }

const MembershipForm = ({ user, now, onClose }: { user: AdminUser; now: Membership; onClose: () => void }) => {
  const { data: groups } = useQuery(classQueries.groups(now.classId))
  const [role, setRole] = useState(now.role)
  const [groupId, setGroupId] = useState(now.groupId)
  const save = useAction(
    async (next: Change) => {
      if (next.role !== now.role) await setMemberRole(now.classId, user.id, next.role)
      if (next.groupId !== now.groupId) await setMemberGroup(now.classId, user.id, next.groupId)
    },
    () => ({ title: `${user.name} updated` }),
  )
  const choices = [...(groups ?? []), { id: null, name: 'No group', members: null }]
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate({ role, groupId }, { onSuccess: onClose })
      }}
    >
      <div>
        <div className="mb-2 text-[12px] font-semibold text-ink-2">Role in the class</div>
        <SegmentedControl label="Role" options={roles} value={role} onChange={setRole} />
      </div>
      {groups ? (
        <fieldset>
          <legend className="mb-2 text-[12px] font-semibold text-ink-2">Study group</legend>
          <div className="grid max-h-[40dvh] grid-cols-2 gap-2 overflow-y-auto p-px">
            {choices.map((g) => (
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
                <span className="shrink-0 text-[11px] text-ink-3">{g.id === now.groupId ? 'Now' : g.members}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <Skeleton className="h-40" />
      )}
      <Button
        type="submit"
        size="lg"
        disabled={save.isPending || (role === now.role && groupId === now.groupId)}
        className="disabled:opacity-40"
      >
        {save.isPending ? 'Saving…' : 'Save'}
      </Button>
    </form>
  )
}

const Body = ({ user, onClose }: { user: AdminUser; onClose: () => void }) => (
  <div className="flex flex-col gap-4">
    <div className="flex items-center gap-3 rounded-2xl bg-surface p-3">
      <Avatar name={user.name} src={user.avatar} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold">{user.name}</span>
        <span className="block truncate text-[12px] text-ink-2">
          {user.department ? `${user.department} · ${user.className}` : user.email}
        </span>
      </span>
      {user.whatsapp ? (
        <a
          href={`https://wa.me/${user.whatsapp.slice(1)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-[12px] font-semibold"
        >
          <MessageCircle size={14} /> {formatWhatsapp(user.whatsapp)}
        </a>
      ) : null}
    </div>
    {user.classId && user.role ? (
      <MembershipForm user={user} now={{ classId: user.classId, role: user.role, groupId: user.groupId }} onClose={onClose} />
    ) : (
      <p className="rounded-2xl bg-surface p-4 text-[13px] text-ink-2">Not in a class, so there is no role or study group to change.</p>
    )}
  </div>
)

/** Admin action: change someone's role and study group in their class. */
export const MemberSheet = ({ user, onClose }: { user: AdminUser | null; onClose: () => void }) => (
  <BottomSheet open={user !== null} onClose={onClose} title="Role and study group">
    {user ? <Body key={user.id} user={user} onClose={onClose} /> : null}
  </BottomSheet>
)
