import { useQuery } from '@tanstack/react-query'
import { Check, Copy, ExternalLink, Link2, ShieldCheck, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '#/lib/date'
import { termName } from '#/lib/labels'
import { inviteUrl } from '#/lib/links'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { createAdminInvite } from '#/services/admin.service'
import { createInvite } from '#/services/classes.service'
import { Button, buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { FieldError } from '#/components/ui/FieldError'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import { useCopyLink } from './useCopyLink'
import type React from 'react'
import type { InviteKind, SchoolNode, Term } from '#/types/api'

const EXPIRY = [
  { value: '7', label: 'In 7 days' },
  { value: '30', label: 'In 30 days' },
  { value: 'term', label: 'End of semester' },
  { value: 'never', label: 'Never' },
] as const

type Expiry = (typeof EXPIRY)[number]['value']

const expiryDay = (expiry: Expiry, today: string, term: Term | null) => {
  if (expiry === 'never') return null
  if (expiry === 'term') return term ? term.endsOn : null
  return addDays(today, Number(expiry))
}

type CreateInviteCardProps = {
  today: string
  /** The class the link is for, or every class (plus admin invites) to choose from (admins). */
  target: { classId: string } | { schools: Array<SchoolNode> }
}

type CreateInput =
  | { kind: 'class'; classId: string; label: string; expiresOn: string | null }
  | { kind: 'admin'; email: string; label: string; expiresOn: string | null }

/** The form that makes a new sign-up link, and the link it just made. */
export const CreateInviteCard = ({ today, target }: CreateInviteCardProps) => {
  const fixed = 'classId' in target
  const [kind, setKind] = useState<InviteKind>('class')
  const isAdminKind = !fixed && kind === 'admin'
  const departments = fixed ? [] : target.schools.flatMap((s) => s.departments).filter((d) => d.classes.length > 0)
  const [picked, setPicked] = useState<string>()
  const classId = fixed ? target.classId : (picked ?? departments.at(0)?.classes.at(0)?.id)
  const { data: klass } = useQuery({
    ...classQueries.detail(classId ?? ''),
    enabled: !isAdminKind && classId !== undefined,
  })
  const copy = useCopyLink()
  const create = useAction((input: CreateInput) =>
    input.kind === 'admin'
      ? createAdminInvite({ label: input.label, email: input.email, expiresOn: input.expiresOn })
      : createInvite(input.classId, { label: input.label, expiresOn: input.expiresOn }),
  )
  const [label, setLabel] = useState('')
  const [email, setEmail] = useState('')
  const [expiry, setExpiry] = useState<Expiry>('30')
  const [error, setError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const made = create.data
  // A semester that is already over can't be an expiry date; admin invites don't have a term.
  const termEnd = isAdminKind ? null : expiryDay('term', today, klass?.term ?? null)
  const options = EXPIRY.filter((x) => x.value !== 'term' || (termEnd !== null && termEnd >= today))
  const effectiveExpiry: Expiry = isAdminKind && expiry === 'term' ? '30' : expiry
  const HeaderIcon = isAdminKind ? ShieldCheck : Link2

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const name = label.trim()
    setEmailError(null)
    if (name.length < 3) {
      setError('Give the link a name of 3 to 60 characters, e.g. “AI · 2026 second semester”.')
      return
    }
    if (isAdminKind) {
      const normalizedEmail = email.trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        setError(null)
        setEmailError('Enter the Google email address for the new admin.')
        return
      }
      setError(null)
      create.mutate(
        { kind: 'admin', email: normalizedEmail, label: name, expiresOn: expiryDay(effectiveExpiry, today, null) },
        {
          onSuccess: (invite) => {
            setLabel('')
            setEmail('')
            void copy(invite.token, invite.label)
          },
        },
      )
      return
    }
    if (!classId || !klass) {
      setError('Add a class first (Admin → Schools).')
      return
    }
    setError(null)
    create.mutate(
      { kind: 'class', classId, label: name, expiresOn: expiryDay(effectiveExpiry, today, klass.term) },
      {
        onSuccess: (invite) => {
          setLabel('')
          void copy(invite.token, invite.label)
        },
      },
    )
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 bg-ink p-5 text-white">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-hl text-ink">
          <HeaderIcon size={19} />
        </span>
        <div>
          <h2 className="text-[17px] font-semibold">
            {fixed ? 'Invite your class' : isAdminKind ? 'Invite an app admin' : 'Create a sign-up link'}
          </h2>
          <p className="text-[12px] text-white/60">
            {isAdminKind
              ? 'Single-use link locked to one Google email. Grants Admin console access without attaching to a university.'
              : 'Buddy is invite-only. Anyone eligible with the link can join until it expires or you revoke it.'}
          </p>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-5">
        {fixed ? null : (
          <SegmentedControl
            label="Invite type"
            options={[
              { value: 'class' as const, label: 'Class invite' },
              { value: 'admin' as const, label: 'Admin invite' },
            ]}
            value={kind}
            onChange={(next) => {
              setKind(next)
              setError(null)
              setEmailError(null)
            }}
          />
        )}

        <label className={fieldClass}>
          Link name
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={isAdminKind ? 'Operations admin invite' : 'AI · 2026 second semester'}
            maxLength={60}
            aria-invalid={error !== null}
            className={controlClass}
          />
          <FieldError message={error} />
        </label>

        {isAdminKind ? (
          <label className={fieldClass}>
            Admin Google email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gmail.com"
              aria-invalid={emailError !== null}
              className={controlClass}
            />
            <FieldError message={emailError} />
          </label>
        ) : fixed ? null : (
          <label className={fieldClass}>
            Class
            <select value={classId ?? ''} onChange={(e) => setPicked(e.target.value)} className={controlClass}>
              {departments.map((d) => (
                <optgroup key={d.id} label={d.name}>
                  {d.classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {d.name} · {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}

        {!isAdminKind && klass ? (
          <p className="text-[12px] leading-5 text-ink-3">
            New students join {klass.programme}
            {klass.term ? `, ${termName(klass.term)}` : ''}, then pick their study group.
          </p>
        ) : null}

        <label className={fieldClass}>
          Expires
          <select value={effectiveExpiry} onChange={(e) => setExpiry(e.target.value as Expiry)} className={controlClass}>
            {options.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
        </label>

        <Button type="submit" size="lg" disabled={create.isPending} className="w-full disabled:opacity-60">
          <Sparkles size={16} /> {create.isPending ? 'Generating…' : 'Generate link'}
        </Button>
      </form>

      {made ? (
        <div className="mx-5 mb-5 rounded-2xl bg-hl-soft p-4 ring-1 ring-hl">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold">
            <Check size={14} strokeWidth={3} /> Link ready to share
          </div>
          <div className="mt-1 text-[14px] font-semibold">{made.label}</div>
          <code className="mt-2 block truncate rounded-lg bg-surface px-3 py-2 font-mono text-[12px] text-ink-2">{inviteUrl(made.token)}</code>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => void copy(made.token, made.label)}>
              <Copy size={14} /> Copy again
            </Button>
            <a href={inviteUrl(made.token)} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'outline', size: 'sm' })}>
              <ExternalLink size={14} /> Preview
            </a>
          </div>
        </div>
      ) : null}
    </Card>
  )
}
