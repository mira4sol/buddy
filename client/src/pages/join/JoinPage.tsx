import { CalendarCheck, Flame, Link2Off, Users } from 'lucide-react'
import { useState } from 'react'
import { formatShortDay } from '#/lib/date'
import { inviteStatus } from '#/lib/invites'
import { useToday } from '#/hooks/useToday'
import { groupsOf, memberCounts, useClassStore } from '#/store/useClassStore'
import { useInviteStore } from '#/store/useInviteStore'
import { useSchoolName } from '#/store/useAcademicStore'
import { useToastStore } from '#/store/useToastStore'
import { BrandMark } from '#/components/layout/BrandMark'
import type { InviteLink, InviteStatus } from '#/types/study'
import { GroupPicker } from './GroupPicker'
import type React from 'react'

const GoogleMark = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
)

const Perk = ({ icon: Icon, children }: { icon: typeof Flame; children: React.ReactNode }) => (
  <li className="flex items-center gap-3 text-[14px]">
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-hl text-ink">
      <Icon size={17} fill={Icon === Flame ? 'var(--color-ink)' : 'none'} />
    </span>
    <span className="text-white/85">{children}</span>
  </li>
)

const Invited = ({ invite }: { invite: InviteLink }) => {
  const show = useToastStore((s) => s.show)
  const schoolName = useSchoolName()
  const allGroups = useClassStore((s) => s.groups)
  const membership = useClassStore((s) => s.membership)
  const groups = groupsOf(allGroups, invite.department)
  const counts = memberCounts(membership)
  const [groupId, setGroupId] = useState<string | null>(null)
  const needsGroup = groups.length > 0 && groupId === null
  return (
    <div className="overflow-hidden rounded-[28px] bg-surface shadow-hero">
      <div className="relative overflow-hidden bg-ink p-6 text-white lg:p-8">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-hl/10" />
        <div className="text-[11px] font-semibold uppercase tracking-[.06em] text-hl">You’re invited</div>
        <h1 className="mt-2 text-[30px] font-bold leading-9 tracking-[-0.7px] lg:text-[36px] lg:leading-[42px]">
          Join your classmates on Quad
        </h1>
        <p className="mt-2 text-[14px] text-white/65">
          {invite.label} · {invite.programme}
        </p>
        <ul className="mt-6 flex flex-col gap-3">
          <Perk icon={CalendarCheck}>Tick off each week’s lectures as you finish them</Perk>
          <Perk icon={Flame}>Keep a study streak and climb your school’s board</Perk>
          <Perk icon={Users}>Read with your study group and beat other groups each week</Perk>
        </ul>
      </div>
      <div className="flex flex-col gap-4 p-6 lg:p-8">
        <dl className="grid grid-cols-2 gap-3 text-[13px]">
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-[11px] text-ink-3">School</dt>
            <dd className="font-semibold">{schoolName(invite.schoolId)}</dd>
          </div>
          <div className="rounded-2xl bg-paper p-3">
            <dt className="text-[11px] text-ink-3">Department</dt>
            <dd className="font-semibold">{invite.department}</dd>
          </div>
        </dl>
        {groups.length > 0 ? (
          <GroupPicker groups={groups} counts={counts} value={groupId} onChange={setGroupId} />
        ) : (
          <p className="rounded-2xl bg-paper p-3 text-[13px] text-ink-2">
            Your class has no study groups yet. Your class rep will add you to one.
          </p>
        )}
        <button
          type="button"
          disabled={needsGroup}
          onClick={() =>
            show({ title: 'Google sign-in isn’t connected yet', sub: 'This link is valid. Sign-up opens when the API is live.' })
          }
          className="flex h-[54px] w-full items-center justify-center gap-3 rounded-full border border-line bg-surface text-[16px] font-semibold shadow-card transition hover:border-ink active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-line"
        >
          <GoogleMark /> Continue with Google
        </button>
        <p className="text-center text-[12px] text-ink-2">
          {needsGroup ? 'Pick your study group to continue. ' : ''}Use your <b className="text-ink">@miva.edu.ng</b> account.
          {invite.expiresDay ? ` This link works until ${formatShortDay(invite.expiresDay)}.` : ''}
        </p>
      </div>
    </div>
  )
}

const reasons: Record<Exclude<InviteStatus, 'active'> | 'missing', string> = {
  missing: 'We couldn’t find this invite link. Check that you copied all of it.',
  expired: 'This invite link has expired.',
  revoked: 'This invite link was turned off.',
}

const NotValid = ({ reason }: { reason: keyof typeof reasons }) => (
  <div className="rounded-[28px] bg-surface p-8 text-center shadow-hero">
    <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-behind-soft text-behind">
      <Link2Off size={26} />
    </span>
    <h1 className="mt-4 text-[24px] font-bold tracking-[-0.5px]">This link isn’t working</h1>
    <p className="mt-2 text-[14px] text-ink-2">{reasons[reason]}</p>
    <p className="mt-4 rounded-2xl bg-paper p-3 text-[13px] text-ink-2">
      Quad is invite-only. Ask your course rep or a Quad admin for a new sign-up link.
    </p>
  </div>
)

/** Public sign-up page for /join/:token. Only a live invite link lets anyone in. */
export const JoinPage = ({ token }: { token: string }) => {
  const today = useToday()
  const invite = useInviteStore((s) => s.invites.find((i) => i.token === token))
  const status = invite ? inviteStatus(invite, today) : null
  return (
    <div className="mx-auto flex min-h-dvh max-w-[520px] animate-screen-in flex-col gap-6 px-5 pb-10 pt-[calc(env(safe-area-inset-top)+28px)] lg:justify-center lg:pt-10">
      <BrandMark />
      {invite && status === 'active' ? (
        <Invited invite={invite} />
      ) : (
        <NotValid reason={status === 'expired' || status === 'revoked' ? status : 'missing'} />
      )}
    </div>
  )
}
