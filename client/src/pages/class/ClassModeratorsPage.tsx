import { useSuspenseQuery } from '@tanstack/react-query'
import { ShieldCheck, UserCog, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { formatShortDay } from '#/lib/date'
import { plural, roleLabel } from '#/lib/labels'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { setMemberRole } from '#/services/classes.service'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { Tag } from '#/components/ui/Tag'
import { controlClass } from '#/components/ui/formStyles'
import { ClassScreen, useActiveClass } from './ClassScreen'
import type { ClassRole, Member } from '#/types/api'

type RoleChange = { member: Member; role: ClassRole }

type RoleCardProps = {
  role: 'rep' | 'moderator'
  title: string
  note: string
  empty: string
  members: Array<Member>
  /** This person may give and take away the role. */
  canChange: boolean
  pending: boolean
  onChange: (change: RoleChange) => void
}

/** Everyone with one role, and the form to give it to someone else. */
const RoleCard = ({ role, title, note, empty, members, canChange, pending, onChange }: RoleCardProps) => {
  const [pick, setPick] = useState('')
  const holders = members.filter((m) => m.role === role)
  // Making a moderator a rep is fine; a rep is never quietly moved down.
  const candidates = members.filter((m) => m.role !== role && m.role !== 'rep')
  return (
    <Card className="px-5 py-2">
      <div className="flex items-center justify-between pt-3">
        <h2 className="text-[17px] font-semibold">{title}</h2>
        <span className="text-[12px] text-ink-2">{note}</span>
      </div>
      {holders.length === 0 ? <p className="py-4 text-[13px] text-ink-2">{empty}</p> : null}
      <ul className="divide-y divide-line">
        {holders.map((member) => (
          <li key={member.id} className="flex items-center gap-3 py-3">
            <Avatar name={member.name} src={member.avatar} size={40} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-[14px] font-semibold">{member.name}</span>
                <Tag>Since {formatShortDay(member.roleSinceDay)}</Tag>
              </span>
              <span className="block truncate text-[12px] text-ink-2">{member.email}</span>
            </span>
            {canChange ? (
              <IconButton
                label={`Remove ${member.name} as ${roleLabel[role].toLowerCase()}`}
                size={36}
                disabled={pending}
                onClick={() => onChange({ member, role: 'student' })}
              >
                <X size={16} />
              </IconButton>
            ) : null}
          </li>
        ))}
      </ul>
      {canChange ? (
        <form
          className="flex gap-2 border-t border-line py-4"
          onSubmit={(e) => {
            e.preventDefault()
            const member = candidates.find((m) => m.id === pick)
            if (!member) return
            onChange({ member, role })
            setPick('')
          }}
        >
          <select aria-label={`Classmate to make a ${roleLabel[role].toLowerCase()}`} value={pick} onChange={(e) => setPick(e.target.value)} className={controlClass}>
            <option value="">Choose a classmate…</option>
            {candidates.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <Button type="submit" size="lg" disabled={!pick || pending} className="disabled:opacity-40">
            <UserPlus size={16} /> Add
          </Button>
        </form>
      ) : null}
    </Card>
  )
}

const rules = [
  'Only an app admin sets the class rep.',
  'The class rep and admins add or remove moderators.',
  'Moderators, the class rep and admins can move students between study groups.',
]

export const ClassModeratorsPage = () => {
  const klass = useActiveClass()
  const { data: members } = useSuspenseQuery(classQueries.members(klass.id))
  const change = useAction(
    ({ member, role }: RoleChange) => setMemberRole(klass.id, member.id, role),
    (_result, { member, role }) => ({
      title: role === 'student' ? `${member.name} is a student again` : `${member.name} is now a ${roleLabel[role].toLowerCase()}`,
    }),
  )
  const shared = { members, pending: change.isPending, onChange: change.mutate }

  return (
    <ClassScreen title="Moderators">
      <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <RoleCard
            role="rep"
            title="Class rep"
            note="Set by an admin"
            empty="No class rep yet. An app admin sets one."
            canChange={klass.isAdmin}
            {...shared}
          />
          <RoleCard
            role="moderator"
            title="Moderators"
            note={plural(members.filter((m) => m.role === 'moderator').length, 'person', 'people')}
            empty="No moderators yet."
            canChange={klass.canLead}
            {...shared}
          />
        </div>

        <Card className="flex flex-col gap-4 bg-ink p-5 text-white">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-hl text-ink">
            <UserCog size={20} />
          </span>
          <div>
            <h2 className="text-[17px] font-semibold">Who runs {klass.department}</h2>
            <p className="mt-1 text-[13px] leading-5 text-white/70">
              The rep and moderators keep the class right: courses, each week’s title, lectures and links, XP, study groups and
              invite links. The rep also sets the level and semester.
            </p>
          </div>
          <ul className="flex flex-col gap-2 text-[13px] text-white/80">
            {rules.map((rule) => (
              <li key={rule} className="flex gap-2">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-hl" /> {rule}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </ClassScreen>
  )
}
