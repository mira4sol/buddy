import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Building2, CalendarRange, Globe, Landmark, Lock, Plus, Users, X } from 'lucide-react'
import { useState } from 'react'
import { formatShortDay } from '#/lib/date'
import { plural } from '#/lib/labels'
import { adminQueries } from '#/hooks/admin/queries'
import { useAction } from '#/hooks/useAction'
import { createUniversity } from '#/services/admin.service'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { EmptyState } from '#/components/ui/EmptyState'
import { FieldError } from '#/components/ui/FieldError'
import { IconButton } from '#/components/ui/IconButton'
import { StatCard } from '#/components/ui/StatCard'
import { Tag } from '#/components/ui/Tag'
import { controlClass, fieldClass } from '#/components/ui/formStyles'
import { AdminScreen } from './AdminScreen'
import type { UniversityInput } from '#/types/api'

const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/

export const normalizeDomain = (raw: string) => raw.trim().replace(/^@+/, '').toLowerCase()

/** "Miva University" -> "MU"; "Lagos State University" -> "LS". */
export const universityMark = (name: string) => {
  const words = name
    .split(/\s+/)
    .filter((w) => !['of', 'and', 'the', '&'].includes(w.toLowerCase()))
  return (words.length <= 1 ? name.slice(0, 2) : words.map((w) => w[0]).join('').slice(0, 2)).toUpperCase()
}

type UniversityFormProps = {
  initial: UniversityInput
  submitLabel: string
  pending: boolean
  onSubmit: (input: UniversityInput) => void
  onCancel?: () => void
}

/** Shared form for adding a university or editing its domain & strict sign-up settings. */
export const UniversityForm = ({ initial, submitLabel, pending, onSubmit, onCancel }: UniversityFormProps) => {
  const [name, setName] = useState(initial.name)
  const [domain, setDomain] = useState(initial.emailDomain ?? '')
  const [strictDomain, setStrictDomain] = useState(initial.strictDomain)
  const [tried, setTried] = useState(false)

  const cleanName = name.trim()
  const cleanDomain = normalizeDomain(domain)
  const badName = tried && cleanName.length < 3
  const missingDomain = tried && strictDomain && cleanDomain === ''
  const badDomain = tried && cleanDomain !== '' && !DOMAIN_RE.test(cleanDomain)

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (cleanName.length < 3) return
        if (strictDomain && cleanDomain === '') return
        if (cleanDomain !== '' && !DOMAIN_RE.test(cleanDomain)) return
        onSubmit({
          name: cleanName,
          emailDomain: cleanDomain === '' ? null : cleanDomain,
          strictDomain,
        })
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <label className={fieldClass}>
          University name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Miva University"
            maxLength={120}
            aria-invalid={badName}
            className={controlClass}
          />
          <FieldError message={badName ? 'Use the university’s full name (at least 3 characters).' : null} />
        </label>
        <label className={fieldClass}>
          Email domain
          <input
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="miva.edu.ng"
            maxLength={120}
            aria-invalid={missingDomain || badDomain}
            className={controlClass}
          />
          <FieldError
            message={
              missingDomain
                ? 'Enter a domain (e.g. miva.edu.ng) to enable strict domain sign-up.'
                : badDomain
                  ? 'Use a valid domain like miva.edu.ng.'
                  : null
            }
          />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-paper p-3.5">
        <input
          type="checkbox"
          checked={strictDomain}
          onChange={(e) => setStrictDomain(e.target.checked)}
          className="mt-0.5 size-4 accent-ink"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-semibold">Strict domain sign-up</span>
          <span className="block text-[12px] text-ink-2">
            When enabled, students joining classes in this university must sign in with a verified Google Workspace account on{' '}
            <b className="text-ink">@{cleanDomain || 'their-domain'}</b>.
          </span>
        </span>
      </label>

      <span className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
        {onCancel ? (
          <Button variant="outline" size="lg" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
      </span>
    </form>
  )
}

const AddUniversityCard = ({ onClose }: { onClose: () => void }) => {
  const add = useAction(createUniversity, (uni) => ({
    title: `${uni.name} added`,
    sub: 'Open it to set its academic calendar and schools.',
  }))
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-start justify-between">
        <div>
          <h2 className="text-[17px] font-semibold">Add a university</h2>
          <p className="text-[12px] text-ink-2">Configure its email domain rule, then add academic calendars that every department follows.</p>
        </div>
        <IconButton label="Close" size={34} onClick={onClose}>
          <X size={17} />
        </IconButton>
      </div>
      <UniversityForm
        initial={{ name: '', emailDomain: null, strictDomain: false }}
        submitLabel="Add university"
        pending={add.isPending}
        onCancel={onClose}
        onSubmit={(input) => add.mutate(input, { onSuccess: onClose })}
      />
    </Card>
  )
}

export const AdminUniversitiesPage = () => {
  const { data: universities } = useSuspenseQuery(adminQueries.universities())
  const [adding, setAdding] = useState(false)

  const totalSchools = universities.reduce((sum, u) => sum + u.schools, 0)
  const totalStudents = universities.reduce((sum, u) => sum + u.students, 0)
  const activeCalendars = universities.reduce(
    (sum, u) => sum + u.calendars.filter((c) => c.status !== 'past').length,
    0,
  )

  return (
    <AdminScreen
      title="Universities"
      actions={
        adding ? null : (
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} /> Add university
          </Button>
        )
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={Landmark} value={universities.length} caption="Universities" />
        <StatCard icon={Building2} value={totalSchools} caption="Schools" />
        <StatCard icon={CalendarRange} value={activeCalendars} caption="Current & upcoming calendars" />
        <StatCard icon={Users} value={totalStudents} caption="Students" />
      </div>

      {adding ? <AddUniversityCard onClose={() => setAdding(false)} /> : null}

      {universities.length === 0 ? (
        <EmptyState icon={Landmark} title="No universities yet">
          Add the first university, configure its email domain rule, and set its academic calendar.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-4">
          {universities.map((uni) => {
            const liveCalendars = uni.calendars.filter((c) => c.status !== 'past')
            const featured = liveCalendars.find((c) => c.status === 'current') ?? liveCalendars.at(-1)
            return (
              <li key={uni.id}>
                <Link
                  to="/admin/universities/$universityId"
                  params={{ universityId: uni.id }}
                  className="flex h-full flex-col gap-4 rounded-[22px] bg-surface p-5 shadow-card transition hover:-translate-y-0.5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-[15px] font-bold text-hl">
                      {universityMark(uni.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[16px] font-semibold leading-5">{uni.name}</span>
                      <span className="mt-0.5 block text-[12px] text-ink-2">
                        {plural(uni.schools, 'school')} · {plural(uni.classes, 'class')} · {plural(uni.students, 'student')}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {uni.strictDomain && uni.emailDomain ? (
                      <Tag tone="ink" className="gap-1 text-hl">
                        <Lock size={11} /> @{uni.emailDomain}
                      </Tag>
                    ) : (
                      <Tag className="gap-1">
                        <Globe size={11} /> {uni.emailDomain ? `Open (@${uni.emailDomain})` : 'Open domain'}
                      </Tag>
                    )}
                    {featured ? (
                      <Tag className={featured.status === 'current' ? 'bg-hl text-ink' : undefined}>
                        {featured.name} · {formatShortDay(featured.startsOn)} – {formatShortDay(featured.endsOn)}
                      </Tag>
                    ) : (
                      <Tag className="bg-behind-soft text-behind">No active calendar</Tag>
                    )}
                  </div>

                  <span className="mt-auto flex items-center gap-1 text-[13px] font-semibold">
                    Manage settings & calendars <ArrowRight size={14} />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </AdminScreen>
  )
}
