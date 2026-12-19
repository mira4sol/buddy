import { Check } from 'lucide-react'
import { cn } from '#/lib/cn'

type WeekCheckProps = {
  done: boolean
  /** Spoken name, e.g. "PHY 102 week 5". */
  label: string
  onToggle: () => void
  /** Lime ring for the week that is due now. */
  due?: boolean
  className?: string
}

/**
 * Round tick box for a course week. Ink when done, so the state is visible
 * without hovering; pressing a ticked box unticks it. The hit area is 44px.
 */
export const WeekCheck = ({ done, label, onToggle, due = false, className }: WeekCheckProps) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={done}
    aria-label={label}
    onClick={onToggle}
    className={cn('group flex size-11 shrink-0 items-center justify-center rounded-full', className)}
  >
    <span
      className={cn(
        'flex size-7 items-center justify-center rounded-full border-2 transition active:scale-90',
        done
          ? 'border-ink bg-ink text-hl'
          : due
            ? 'border-ink bg-hl/40 text-transparent group-hover:text-ink/40'
            : 'border-star-off bg-surface text-transparent group-hover:border-ink-3 group-hover:text-ink-3',
      )}
    >
      <Check size={15} strokeWidth={3.25} />
    </span>
  </button>
)
