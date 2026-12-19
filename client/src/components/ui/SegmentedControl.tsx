import { cn } from '#/lib/cn'

type SegmentedControlProps<T extends string> = {
  options: ReadonlyArray<{ value: T; label: string }>
  value: T
  onChange?: (value: T) => void
  label: string
  className?: string
  itemClassName?: string
}

export const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  label,
  className,
  itemClassName,
}: SegmentedControlProps<T>) => (
  <div
    role="radiogroup"
    aria-label={label}
    className={cn('flex rounded-xl bg-segment p-[3px]', className)}
  >
    {options.map((option) => {
      const active = option.value === value
      return (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => onChange?.(option.value)}
          className={cn(
            'flex-1 rounded-[9px] py-1.5 text-center text-[13px]',
            active ? 'bg-surface font-semibold shadow-sm' : 'font-medium',
            itemClassName,
          )}
        >
          {option.label}
        </button>
      )
    })}
  </div>
)
