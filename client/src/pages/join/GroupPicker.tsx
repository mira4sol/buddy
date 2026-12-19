import { Check } from 'lucide-react'
import { cn } from '#/lib/cn'
import type { StudyGroup } from '#/types/study'

type GroupPickerProps = {
  groups: Array<StudyGroup>
  /** Members per group id. */
  counts: Record<string, number>
  value: string | null
  onChange: (id: string) => void
}

/** Radio tiles for the study group a new student was assigned to. */
export const GroupPicker = ({ groups, counts, value, onChange }: GroupPickerProps) => (
  <fieldset>
    <legend className="mb-2 text-[13px] font-semibold">
      Your study group
      <span className="block text-[12px] font-normal text-ink-2">
        Pick the group your class assigned you. It is your team for ranks and team matches.
      </span>
    </legend>
    <div className="grid grid-cols-2 gap-2">
      {groups.map((group) => {
        const selected = value === group.id
        const members = counts[group.id] ?? 0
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
              {members} {members === 1 ? 'member' : 'members'}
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
  </fieldset>
)
