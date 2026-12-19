import { Link } from '@tanstack/react-router'
import { Link2Off, ShieldCheck } from 'lucide-react'
import { formatShortDay } from '#/lib/date'
import { buttonClass } from '#/components/ui/Button'
import { AuthLayout } from './AuthLayout'
import { GoogleButton } from './GoogleButton'
import type { InvitePreview, InviteStatus } from '#/types/api'

const reasons: Record<Exclude<InviteStatus, 'active'> | 'missing', string> = {
  missing: 'We couldn’t find this invite link. Check that you copied all of it.',
  used: 'This invite link has already been used.',
  expired: 'This invite link has expired.',
  revoked: 'This invite link was turned off.',
}

const NotValid = ({ reason }: { reason: keyof typeof reasons }) => (
  <AuthLayout eyebrow="Invite link" headline="Read every week. Together.">
    <span className="flex size-14 items-center justify-center rounded-2xl bg-behind-soft text-behind">
      <Link2Off size={26} />
    </span>
    <h2 className="mt-5 text-[28px] font-bold leading-9 tracking-[-0.6px]">This link isn’t working</h2>
    <p className="mt-2 text-[15px] text-ink-2">
      {reasons[reason]} {reason === 'used' ? 'Sign in below if this is your account.' : 'Ask for a new one.'}
    </p>
    <Link to="/login" className={buttonClass({ variant: 'outline', size: 'lg', className: 'mt-6' })}>
      I already have an account
    </Link>
  </AuthLayout>
)

/** Public sign-up page for /join/:token. Only a live invite link lets anyone new in. */
export const JoinPage = ({ token, invite }: { token: string; invite: InvitePreview | null }) => {
  if (invite?.status !== 'active') return <NotValid reason={invite?.status ?? 'missing'} />

  if (invite.kind === 'admin') {
    return (
      <AuthLayout eyebrow="Admin invite" headline="Manage Buddy across universities.">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-ink text-hl">
          <ShieldCheck size={26} />
        </span>
        <h2 className="mt-5 text-[28px] font-bold leading-9 tracking-[-0.6px]">App administrator</h2>
        <p className="mt-1.5 text-[15px] text-ink-2">{invite.label}</p>
        <div className="mt-6">
          <GoogleButton invite={token} />
        </div>
        <p className="mt-3 text-center text-[12px] leading-5 text-ink-2">
          Sign in with the Google account this invite was created for. You’ll go straight to the Admin console.
          {invite.expiresOn ? ` This link works until ${formatShortDay(invite.expiresOn)}.` : ''}
        </p>
      </AuthLayout>
    )
  }

  const facts = [
    { label: 'Class', value: invite.className },
    { label: 'Programme', value: invite.programme },
    { label: 'School', value: invite.school },
  ]
  return (
    <AuthLayout eyebrow="You’re invited" headline="Join your classmates on Buddy">
      <h2 className="text-[28px] font-bold leading-9 tracking-[-0.6px]">{invite.department}</h2>
      <p className="mt-1.5 text-[15px] text-ink-2">{invite.label}</p>
      <dl className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface px-4">
        {facts.map((f) => (
          <div key={f.label} className="flex justify-between gap-4 py-3 text-[13px]">
            <dt className="text-ink-2">{f.label}</dt>
            <dd className="text-right font-semibold">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6">
        <GoogleButton invite={token} />
      </div>
      <p className="mt-3 text-center text-[12px] leading-5 text-ink-2">
        {invite.strictDomain && invite.emailDomain ? (
          <>
            Use your <b className="font-semibold text-ink">@{invite.emailDomain}</b> account.
          </>
        ) : (
          'Use your Google account.'
        )}{' '}
        Next you’ll pick your study group.
        {invite.expiresOn ? ` This link works until ${formatShortDay(invite.expiresOn)}.` : ''}
      </p>
    </AuthLayout>
  )
}
