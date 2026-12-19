import { Check } from 'lucide-react'
import { cn } from '#/lib/cn'
import { plural } from '#/lib/labels'
import type { StudyGroup } from '#/types/api'

type GroupPickerProps = {
  groups: Array<StudyGroup>
  value: string | null
  onChange: (id: string) => void
  /** The form was sent without a choice. */
  missing?: boolean
}

/** Radio tiles for the study group a new student was assigned to. */
export const GroupPicker = ({ groups, value, onChange, missing = false }: GroupPickerProps) => (
  <fieldset>
    <legend className="mb-2 text-[13px] font-semibold">
      Your study group
      <span className="block text-[12px] font-normal text-ink-2">
        Pick the one your class assigned you. It’s your team on the board, and only an admin can change it later.
      </span>
    </legend>
    <div className="grid grid-cols-2 gap-2">
      {groups.map((group) => {
        const selected = value === group.id
        return (
          <label
            key={group.id}
            className={cn(
              'relative flex cursor-pointer flex-col rounded-2xl border bg-surface px-3.5 py-3 transition hover:border-ink-3',
              selected ? 'border-ink bg-hl-soft ring-1 ring-ink' : 'border-line',
              'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink',
            )}
          >
            <input
              type="radio"
              name="group"
              value={group.id}
              checked={selected}
              onChange={() => onChange(group.id)}
              className="sr-only"
            />
            <span className="truncate pr-6 text-[14px] font-semibold">{group.name}</span>
            <span className="text-[11px] text-ink-2">
              {plural(group.members, 'member')}
            </span>
            <span
              className={cn(
                'absolute right-3 top-3 flex size-5 items-center justify-center rounded-full border',
                selected ? 'border-ink bg-ink text-hl' : 'border-line',
              )}
            >
              {selected ? <Check size={12} strokeWidth={3} /> : null}
            </span>
          </label>
        )
      })}
    </div>
    {missing ? (
      <p role="alert" className="mt-2 text-[12px] font-medium text-behind">
        Pick your study group to continue.
      </p>
    ) : null}
  </fieldset>
)
