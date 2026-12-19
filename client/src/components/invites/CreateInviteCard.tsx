import { Check, Copy, ExternalLink, Link2, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { addDays } from '#/lib/date'
import { inviteUrl } from '#/lib/invites'
import { me } from '#/lib/sample-data'
import { term } from '#/lib/sample-courses'
import { useAcademicStore } from '#/store/useAcademicStore'
import { useInviteStore } from '#/store/useInviteStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import type { InviteLink } from '#/types/study'
import { useCopyLink } from './useCopyLink'

const EXPIRY = [
  { value: '7', label: 'In 7 days' },
  { value: '30', label: 'In 30 days' },
  { value: 'term', label: 'End of semester' },
  { value: 'never', label: 'Never' },
] as const

type Expiry = (typeof EXPIRY)[number]['value']

const expiryDay = (expiry: Expiry, today: string) => {
  if (expiry === 'never') return null
  if (expiry === 'term') return addDays(term.startDay, term.weeks * 7 - 1)
  return addDays(today, Number(expiry))
}

type CreateInviteCardProps = {
  today: string
  /** Fixes the link to this class; without it the form asks for a department. */
  department?: string
}

/** The form that makes a new sign-up link, and the link it just made. */
export const CreateInviteCard = ({
  today,
  department: fixedDepartment,
}: CreateInviteCardProps) => {
  const create = useInviteStore((s) => s.create)
  const copy = useCopyLink()
  const [label, setLabel] = useState('')
  const schools = useAcademicStore((s) => s.schools)
  const departments = useAcademicStore((s) => s.departments)
  const [targetId, setTargetId] = useState(departments.at(0)?.id ?? '')
  const target = fixedDepartment
    ? departments.find((d) => d.name === fixedDepartment)
    : (departments.find((d) => d.id === targetId) ?? departments.at(0))
  const [expiry, setExpiry] = useState<Expiry>('30')
  const [error, setError] = useState<string | null>(null)
  const [made, setMade] = useState<InviteLink | null>(null)

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const name = label.trim()
    if (name.length < 3 || name.length > 60) {
      setError(
        'Give the link a name of 3 to 60 characters, e.g. “AI · 2026 second semester”.',
      )
      return
    }
    if (!target) {
      setError('Add a school and department first (Admin → Schools).')
      return
    }
    const { schoolId, name: department, programme } = target
    const invite = create(
      {
        label: name,
        schoolId,
        department,
        programme,
        expiresDay: expiryDay(expiry, today),
      },
      me.name,
    )
    setMade(invite)
    setError(null)
    setLabel('')
    void copy(invite.token, invite.label)
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 bg-ink p-5 text-white">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-hl text-ink">
          <Link2 size={19} />
        </span>
        <div>
          <h2 className="text-[17px] font-semibold">
            {fixedDepartment ? 'Invite your class' : 'Create a sign-up link'}
          </h2>
          <p className="text-[12px] text-white/60">
            Quad is invite-only. Anyone with the link can join until it expires
            or you revoke it.
          </p>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-4 p-5">
        <label className={fieldClass}>
          Link name
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="AI · 2026 second semester"
            maxLength={60}
            aria-invalid={error !== null}
            aria-describedby={error ? 'invite-error' : undefined}
            className={controlClass}
          />
          {error ? (
            <span id="invite-error" className="font-medium text-behind">
              {error}
            </span>
          ) : null}
        </label>

        {fixedDepartment ? null : (
          <label className={fieldClass}>
            Department
            <select
              value={target?.id ?? ''}
              onChange={(e) => setTargetId(e.target.value)}
              className={controlClass}
            >
              {schools.map((school) => (
                <optgroup key={school.id} label={school.name}>
                  {departments
                    .filter((d) => d.schoolId === school.id)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
        <p className="text-[12px] leading-5 text-ink-3">
          New students get {target?.programme ?? 'their programme'} and this
          semester’s courses, then pick their study group.
        </p>

        <label className={fieldClass}>
          Expires
          <select
            value={expiry}
            onChange={(e) => setExpiry(e.target.value as Expiry)}
            className={controlClass}
          >
            {EXPIRY.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className={buttonClass({
            variant: 'ink',
            size: 'lg',
            className: 'w-full',
          })}
        >
          <Sparkles size={16} /> Generate link
        </button>
      </form>

      {made ? (
        <div className="mx-5 mb-5 rounded-2xl bg-hl-soft p-4 ring-1 ring-hl">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold">
            <Check size={14} strokeWidth={3} /> Link ready to share
          </div>
          <div className="mt-1 text-[14px] font-semibold">{made.label}</div>
          <code className="mt-2 block truncate rounded-lg bg-surface px-3 py-2 font-mono text-[12px] text-ink-2">
            {inviteUrl(made.token)}
          </code>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => void copy(made.token, made.label)}
              className={buttonClass({ variant: 'ink', size: 'sm' })}
            >
              <Copy size={14} /> Copy again
            </button>
            <a
              href={inviteUrl(made.token)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass({ variant: 'outline', size: 'sm' })}
            >
              <ExternalLink size={14} /> Preview
            </a>
          </div>
        </div>
      ) : null}
    </Card>
  )
}
