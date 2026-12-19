import { useSuspenseQuery } from '@tanstack/react-query'
import { Ban, CalendarClock, Copy, Link2, ShieldCheck, Users } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatDaysAgo, formatShortDay } from '#/lib/date'
import { inviteUrl } from '#/lib/links'
import { adminQueries } from '#/hooks/admin/queries'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { useToday } from '#/hooks/useToday'
import { revokeAdminInvite } from '#/services/admin.service'
import { revokeInvite } from '#/services/classes.service'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ConfirmButton } from '#/components/ui/ConfirmButton'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Tag } from '#/components/ui/Tag'
import type { InviteLink, InviteStatus } from '#/types/api'
import type React from 'react'
import { CreateInviteCard } from './CreateInviteCard'
import { useCopyLink } from './useCopyLink'

type StatusFilter = 'all' | InviteStatus

const statusLabel: Record<InviteStatus, string> = {
  active: 'Active',
  used: 'Used',
  expired: 'Expired',
  revoked: 'Revoked',
}

const StatusTag = ({ status }: { status: InviteStatus }) => (
  <Tag
    className={cn(
      status === 'active' && 'bg-hl text-ink',
      (status === 'used' || status === 'expired') && 'bg-surface-2 text-ink-2',
      status === 'revoked' && 'bg-behind-soft text-behind',
    )}
  >
    {statusLabel[status]}
  </Tag>
)

const InviteRow = ({ invite, today }: { invite: InviteLink; today: string }) => {
  const copy = useCopyLink()
  const isAdminInvite = invite.kind === 'admin'
  const revoke = useAction(
    () => (isAdminInvite ? revokeAdminInvite(invite.id) : revokeInvite(invite.classId ?? '', invite.id)),
    () => ({ title: 'Link revoked', sub: `${invite.label}. Existing accounts keep working.` }),
  )
  const { status, uses } = invite
  const live = status === 'active'
  const Icon = isAdminInvite ? ShieldCheck : Link2

  const expiryText =
    status === 'revoked' && invite.revokedDay
      ? `Revoked ${formatShortDay(invite.revokedDay)}`
      : status === 'used'
        ? 'Claimed'
        : invite.expiresOn === null
          ? 'Never expires'
          : `${status === 'expired' ? 'Expired' : 'Expires'} ${formatShortDay(invite.expiresOn)}`

  const subtitle = isAdminInvite
    ? `App admin · ${invite.email ?? ''}`
    : `${invite.department ?? ''} · ${invite.className ?? ''}`

  return (
    <li className={cn('rounded-[20px] bg-surface p-4 shadow-card lg:p-5', !live && 'opacity-75')}>
      <div className="flex items-start gap-3">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', live ? 'bg-ink text-hl' : 'bg-surface-2 text-ink-3')}>
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold">{invite.label}</span>
            {isAdminInvite ? (
              <Tag tone="ink" className="text-hl">
                Admin
              </Tag>
            ) : null}
            <StatusTag status={status} />
          </div>
          <div className="mt-0.5 text-[12px] text-ink-2">{subtitle}</div>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <div className="text-[20px] font-bold leading-6">{uses}</div>
          <div className="text-[11px] text-ink-2">{isAdminInvite ? 'claimed' : 'joined'}</div>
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
          <Users size={14} /> {uses} {isAdminInvite ? 'claimed' : 'joined'}
        </span>
        <span className="text-[12px] text-ink-3">
          Made {invite.createdBy ? `by ${invite.createdBy} ` : ''}{formatDaysAgo(invite.createdDay, today)}
        </span>
        <span className="ml-auto flex gap-2">
          {live ? (
            <>
              <ConfirmButton question="Stop new sign-ups?" confirmLabel="Revoke" pending={revoke.isPending} onConfirm={() => revoke.mutate()}>
                <Ban size={14} /> Revoke
              </ConfirmButton>
              <Button size="sm" onClick={() => void copy(invite.token, invite.label)}>
                <Copy size={14} /> Copy link
              </Button>
            </>
          ) : null}
        </span>
      </div>
    </li>
  )
}

type BoardProps = { title: string; invites: Array<InviteLink>; form: React.ReactNode; showUsed?: boolean }

const Board = ({ title, invites, form, showUsed = false }: BoardProps) => {
  const today = useToday()
  const [filter, setFilter] = useState<StatusFilter>('all')
  const matching = (f: StatusFilter) => (f === 'all' ? invites : invites.filter((i) => i.status === f))
  const filterValues: Array<StatusFilter> = showUsed
    ? ['all', 'active', 'used', 'expired', 'revoked']
    : ['all', 'active', 'expired', 'revoked']
  const options = filterValues.map((value) => ({
    value,
    label: `${value === 'all' ? 'All' : statusLabel[value]} ${matching(value).length}`,
  }))
  const visible = matching(filter)

  return (
    <div className="grid items-start gap-4 lg:gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
      <div className="xl:sticky xl:top-7">{form}</div>
      <section aria-labelledby="links-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="links-heading" className="text-[20px] font-semibold">
            {title}
          </h2>
          <SegmentedControl
            label="Link status"
            options={options}
            value={filter}
            onChange={setFilter}
            className="w-full sm:w-[440px]"
            itemClassName="whitespace-nowrap text-[12px]"
          />
        </div>
        {visible.length === 0 ? (
          <Card className="p-10 text-center text-[14px] text-ink-2">
            {invites.length === 0 ? 'No links yet. Generate the first one and share it with the class.' : 'No links here.'}
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {visible.map((invite) => (
              <InviteRow key={invite.id} invite={invite} today={today} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** One class's sign-up links (class console). */
export const InviteBoard = ({ classId }: { classId: string }) => {
  const today = useToday()
  const { data } = useSuspenseQuery(classQueries.invites(classId))
  return <Board title="Class links" invites={data} form={<CreateInviteCard today={today} target={{ classId }} />} />
}

/** Every class and admin link (admin console). */
export const AllInvitesBoard = () => {
  const today = useToday()
  const { data } = useSuspenseQuery(adminQueries.invites())
  const { data: schools } = useSuspenseQuery(adminQueries.academic())
  return <Board title="All links" invites={data} showUsed form={<CreateInviteCard today={today} target={{ schools }} />} />
}
