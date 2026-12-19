import { Check, MessageCircle } from 'lucide-react'
import { cn } from '#/lib/cn'
import { formatWhatsapp, toE164 } from '#/lib/whatsapp'

type WhatsappFieldProps = {
  value: string
  onChange: (value: string) => void
  /** Show the error: after the field was left or the form was sent. */
  touched: boolean
  onBlur: () => void
}

/** WhatsApp number in any common format, with the stored form shown once it is valid. */
export const WhatsappField = ({ value, onChange, touched, onBlur }: WhatsappFieldProps) => {
  const number = toE164(value)
  const bad = touched && number === null
  return (
    <label className="block text-[13px] font-semibold">
      WhatsApp number
      <span
        className={cn(
          'mt-2 flex h-[54px] items-center gap-3 rounded-2xl border bg-surface px-4 focus-within:border-ink',
          bad ? 'border-behind' : 'border-line',
        )}
      >
        <MessageCircle size={18} className="shrink-0 text-ink-2" />
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder="0803 123 4567"
          aria-invalid={bad}
          aria-describedby="whatsapp-hint"
          className="min-w-0 flex-1 bg-transparent text-[16px] font-medium outline-none placeholder:font-normal placeholder:text-ink-3"
        />
        {number ? (
          <span className="flex size-6 items-center justify-center rounded-full bg-ink text-hl">
            <Check size={13} strokeWidth={3} />
          </span>
        ) : null}
      </span>
      <span id="whatsapp-hint" className={cn('mt-1.5 block text-[12px] font-normal', bad ? 'text-behind' : 'text-ink-2')}>
        {bad
          ? 'Enter a number like 0803 123 4567, or +44… for other countries.'
          : number
            ? `We’ll save it as ${formatWhatsapp(number)}`
            : 'Only your class rep, moderators and admins can see it.'}
      </span>
    </label>
  )
}
