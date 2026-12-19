import { Ban, CalendarClock, Copy, Link2, Users } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatDaysAgo, formatShortDay } from '#/lib/date'
import { inviteStatus, inviteUrl, inviteUses } from '#/lib/invites'
import { adminUsers } from '#/lib/sample-admin'
import { useToday } from '#/hooks/useToday'
import { useInviteStore } from '#/store/useInviteStore'
import { useToastStore } from '#/store/useToastStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Tag } from '#/components/ui/Tag'
import type { InviteLink, InviteStatus } from '#/types/study'
import { CreateInviteCard } from './CreateInviteCard'
import { useCopyLink } from './useCopyLink'

type StatusFilter = 'all' | InviteStatus

const statusLabel: Record<InviteStatus, string> = { active: 'Active', expired: 'Expired', revoked: 'Revoked' }

const StatusTag = ({ status }: { status: InviteStatus }) => (
  <Tag
    className={cn(
      status === 'active' && 'bg-hl text-ink',
      status === 'expired' && 'bg-surface-2 text-ink-2',
      status === 'revoked' && 'bg-behind-soft text-behind',
    )}
  >
    {statusLabel[status]}
  </Tag>
)

const InviteRow = ({ invite, today }: { invite: InviteLink; today: string }) => {
  const revoke = useInviteStore((s) => s.revoke)
  const show = useToastStore((s) => s.show)
  const copy = useCopyLink()
  const [confirming, setConfirming] = useState(false)
  const status = inviteStatus(invite, today)
  const uses = inviteUses(invite, adminUsers)
  const live = status === 'active'

  const expiryText =
    status === 'revoked' && invite.revokedDay
      ? `Revoked ${formatShortDay(invite.revokedDay)}`
      : invite.expiresDay === null
        ? 'Never expires'
        : `${status === 'expired' ? 'Expired' : 'Expires'} ${formatShortDay(invite.expiresDay)}`

  return (
    <li className={cn('rounded-[20px] bg-surface p-4 shadow-card lg:p-5', !live && 'opacity-75')}>
      <div className="flex items-start gap-3">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', live ? 'bg-ink text-hl' : 'bg-surface-2 text-ink-3')}>
          <Link2 size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold">{invite.label}</span>
            <StatusTag status={status} />
          </div>
          <div className="mt-0.5 text-[12px] text-ink-2">
            {invite.programme}
          </div>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <div className="text-[20px] font-bold leading-6">{uses}</div>
          <div className="text-[11px] text-ink-2">joined</div>
        </div>
      </div>

      <code className={cn('mt-3 block truncate rounded-xl bg-paper px-3 py-2.5 font-mono text-[12px]', live ? 'text-ink' : 'text-ink-3 line-through')}>
        {inviteUrl(invite.token)}
      </code>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
          <CalendarClock size={14} /> {expiryText}
        </span>
        <span className="flex items-center gap-1.5 text-[12px] text-ink-2 sm:hidden">
          <Users size={14} /> {uses} joined
        </span>
        <span className="text-[12px] text-ink-3">
          Made by {invite.createdBy} {formatDaysAgo(invite.createdDay, today)}
        </span>
        <span className="ml-auto flex gap-2">
          {live && !confirming ? (
            <>
              <button type="button" onClick={() => setConfirming(true)} className={buttonClass({ variant: 'outline', size: 'sm' })}>
                <Ban size={14} /> Revoke
              </button>
              <button type="button" onClick={() => void copy(invite.token, invite.label)} className={buttonClass({ variant: 'ink', size: 'sm' })}>
                <Copy size={14} /> Copy link
              </button>
            </>
          ) : null}
          {confirming ? (
            <>
              <span className="self-center text-[12px] font-semibold text-behind">Stop new sign-ups?</span>
              <button type="button" onClick={() => setConfirming(false)} className={buttonClass({ variant: 'outline', size: 'sm' })}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  revoke(invite.token)
                  setConfirming(false)
                  show({ title: 'Link revoked', sub: `${invite.label}. Existing accounts keep working.` })
                }}
                className={buttonClass({ variant: 'behind', size: 'sm' })}
              >
                Revoke
              </button>
            </>
          ) : null}
        </span>
      </div>
    </li>
  )
}

type InviteBoardProps = {
  /** Only this class's links, and new links are for it. Every department when left out. */
  department?: string
}

/** Sign-up links with the form that makes them, shared by the admin and class consoles. */
export const InviteBoard = ({ department }: InviteBoardProps) => {
  const today = useToday()
  const allInvites = useInviteStore((s) => s.invites)
  const invites = department ? allInvites.filter((i) => i.department === department) : allInvites
  const [filter, setFilter] = useState<StatusFilter>('all')
  const count = (f: StatusFilter) => (f === 'all' ? invites.length : invites.filter((i) => inviteStatus(i, today) === f).length)
  const options = (['all', 'active', 'expired', 'revoked'] as Array<StatusFilter>).map((value) => ({
    value,
    label: `${value === 'all' ? 'All' : statusLabel[value]} ${count(value)}`,
  }))
  const visible = invites.filter((i) => filter === 'all' || inviteStatus(i, today) === filter)

  return (
    <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <div className="xl:sticky xl:top-7">
        <CreateInviteCard key={department} today={today} department={department} />
      </div>
      <section aria-labelledby="links-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="links-heading" className="text-[20px] font-semibold">
            {department ? 'Class links' : 'Your links'}
          </h2>
          <SegmentedControl
            label="Link status"
            options={options}
            value={filter}
            onChange={setFilter}
            className="w-full sm:w-[400px]"
            itemClassName="whitespace-nowrap text-[12px]"
          />
        </div>
        {visible.length === 0 ? (
          <Card className="p-10 text-center text-[14px] text-ink-2">No links here.</Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {visible.map((invite) => (
              <InviteRow key={invite.token} invite={invite} today={today} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
