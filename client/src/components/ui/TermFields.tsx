import { formatShortDay } from '#/lib/date'
import { FieldError } from './FieldError'
import { controlClass, fieldClass } from './formStyles'
import type { AcademicCalendar, Term, TermInput } from '#/types/api'

const LEVELS = [100, 200, 300, 400, 500, 600]

export const termIsValid = (term: TermInput) => term.calendarId !== ''

/** Starting point for a new semester: advances level after a second semester and picks the first open calendar. */
export const termAfter = (
  term: Pick<Term, 'level' | 'semester' | 'calendarId'> | null,
  calendars: Array<AcademicCalendar>,
): TermInput => {
  const nextCalendar = calendars.find((c) => c.id !== term?.calendarId) ?? calendars.at(0)
  const level = !term ? 100 : term.semester === 2 ? Math.min(600, term.level + 100) : term.level
  return { level, calendarId: nextCalendar?.id ?? '' }
}

const calendarOptionLabel = (cal: AcademicCalendar) => {
  const tag = cal.status === 'current' ? 'Current' : cal.status === 'upcoming' ? 'Upcoming' : 'Past'
  return `${cal.name} · ${formatShortDay(cal.startsOn)} – ${formatShortDay(cal.endsOn)} (${tag})`
}

type TermFieldsProps = {
  value: TermInput
  onChange: (value: TermInput) => void
  /** Current and upcoming academic calendars available for this university. */
  calendars: Array<AcademicCalendar>
  /** Show what is missing: after the form was sent. */
  tried: boolean
}

/** Level + university academic calendar selector (only current and upcoming calendars are offered). */
export const TermFields = ({ value, onChange, calendars, tried }: TermFieldsProps) => {
  const noCalendar = tried && value.calendarId === ''
  return (
    <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
      <label className={fieldClass}>
        Level
        <select value={value.level} onChange={(e) => onChange({ ...value, level: Number(e.target.value) })} className={controlClass}>
          {LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}L
            </option>
          ))}
        </select>
      </label>
      <label className={fieldClass}>
        Academic calendar
        <select
          value={value.calendarId}
          onChange={(e) => onChange({ ...value, calendarId: e.target.value })}
          disabled={calendars.length === 0}
          aria-invalid={noCalendar}
          className={controlClass}
        >
          {calendars.length === 0 ? (
            <option value="">No current or upcoming calendars</option>
          ) : (
            <>
              {value.calendarId === '' ? <option value="">Select an academic calendar…</option> : null}
              {calendars.map((cal) => (
                <option key={cal.id} value={cal.id}>
                  {calendarOptionLabel(cal)}
                </option>
              ))}
            </>
          )}
        </select>
        <FieldError
          message={
            calendars.length === 0
              ? 'Add a current or upcoming academic calendar under Admin → Universities first.'
              : noCalendar
                ? 'Pick an academic calendar.'
                : null
          }
        />
      </label>
    </div>
  )
}
