import { CircleAlert, Link2 } from 'lucide-react'
import { AuthLayout } from './AuthLayout'
import { GoogleButton } from './GoogleButton'

/** Codes the API sends back to /login?error=… */
const errors: Partial<Record<string, string>> = {
  NOT_MIVA_ACCOUNT:
    'That isn’t a Miva account. Pick your @miva.edu.ng account and try again.',
  DOMAIN_NOT_ALLOWED:
    'That isn’t a Miva account. Pick your @miva.edu.ng account and try again.',
  EMAIL_UNVERIFIED:
    'Your Google email must be verified before you can sign in.',
  INVITE_REQUIRED:
    'You don’t have a Buddy account yet. Open your class’s sign-up link first, then continue with Google.',
  INVITE_INVALID:
    'That invite link has expired or was turned off. Ask your class rep for a new one.',
  INVITE_EMAIL_MISMATCH:
    'That invite link was created for a different email address. Pick the invited Google account and try again.',
  SIGN_IN_EXPIRED:
    'That took too long, so we stopped it to be safe. Please try again.',
  ACCOUNT_MISMATCH:
    'This email is linked to a different Google account. Ask a Buddy admin for help.',
  CANCELLED: 'Sign-in was cancelled. You can try again whenever you’re ready.',
}
const otherError = 'Google sign-in didn’t work this time. Please try again.'

export const LoginPage = ({ error }: { error?: string }) => (
  <AuthLayout eyebrow="For students" headline="Read every week. Together.">
    <h2 className="text-[28px] font-bold leading-9 tracking-[-0.6px]">
      Welcome back
    </h2>
    <p className="mt-1.5 text-[15px] text-ink-2">
      Sign in with your school account to pick up where you left off.
    </p>
    {error ? (
      <p
        role="alert"
        className="mt-5 flex gap-2.5 rounded-2xl bg-behind-soft p-3.5 text-[13px] leading-5 text-behind"
      >
        <CircleAlert size={18} className="mt-px shrink-0" />{' '}
        {errors[error] ?? otherError}
      </p>
    ) : null}
    <div className="mt-7">
      <GoogleButton />
    </div>
    <p className="mt-3 text-center text-[12px] text-ink-2">
      Only <b className="font-semibold text-ink">@miva.edu.ng</b> accounts can
      sign in. You stay signed in for 30 weeks.
    </p>
    <div className="mt-8 flex gap-3 rounded-2xl border border-line bg-surface p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-hl">
        <Link2 size={17} />
      </span>
      <p className="text-[13px] leading-5 text-ink-2">
        <b className="block font-semibold text-ink">New here?</b>
        Buddy is invite-only. Ask your class rep for your class’s sign-up link
        and open it to join.
      </p>
    </div>
  </AuthLayout>
)
