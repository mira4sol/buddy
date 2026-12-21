import { ChevronDown, ChevronUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { cn } from '#/lib/cn'
import { plainMathToTex } from '#/lib/plainMathToTex'
import { Button } from '#/components/ui/Button'
import { MathPreview } from '#/components/ui/RichText'

type QuickKey = {
  label: string
  title: string
  insert: string
  /** Cursor offset from start of `insert` (defaults to end). */
  cursor?: number
}

const QUICK_KEYS: ReadonlyArray<QuickKey> = [
  { label: 'a/b', title: 'Fraction', insert: '() / ()', cursor: 1 },
  { label: 'x²', title: 'Power', insert: '^2' },
  { label: '√', title: 'Square root', insert: 'sqrt()', cursor: 5 },
  { label: '∑', title: 'Summation', insert: 'sum ' },
  { label: 'π', title: 'Pi', insert: 'pi' },
]

const EXTRA_KEYS: ReadonlyArray<QuickKey> = [
  { label: 'Matrix', title: '2×2 Matrix', insert: '[[a, b], [c, d]]', cursor: 2 },
  { label: '∫', title: 'Integral', insert: 'int ' },
  { label: 'xᵢ', title: 'Subscript', insert: '_i' },
  { label: '±', title: 'Plus-minus', insert: ' +- ' },
  { label: '≠', title: 'Not equal', insert: ' != ' },
  { label: '≤', title: 'Less or equal', insert: ' <= ' },
  { label: '≥', title: 'Greater or equal', insert: ' >= ' },
  { label: '→', title: 'Arrow', insert: ' -> ' },
  { label: '⇒', title: 'Implies', insert: ' => ' },
  { label: 'θ', title: 'Theta', insert: 'theta' },
  { label: 'λ', title: 'Lambda', insert: 'lambda' },
  { label: 'σ', title: 'Sigma', insert: 'sigma' },
  { label: '∞', title: 'Infinity', insert: 'inf' },
]

/** Wraps a TeX expression in inline `$...$` or centered `$$...$$` at the target editor cursor. */
export const insertFormula = (
  value: string,
  start: number,
  end: number,
  tex: string,
  centered: boolean,
): { next: string; caret: number } => {
  if (centered) {
    const prefix = start > 0 && value[start - 1] !== '\n' ? '\n' : ''
    const suffix = end < value.length && value[end] !== '\n' ? '\n' : ''
    const inserted = `${prefix}$$\n${tex}\n$$${suffix}`
    const next = `${value.slice(0, start)}${inserted}${value.slice(end)}`
    return { next, caret: start + inserted.length }
  }
  const inserted = `$${tex}$`
  const next = `${value.slice(0, start)}${inserted}${value.slice(end)}`
  return { next, caret: start + inserted.length }
}

/** Inserts a fenced code block at the cursor. */
export const insertCodeBlock = (value: string, start: number, end: number): { next: string; caret: number } => {
  const selected = value.slice(start, end)
  const prefix = start > 0 && value[start - 1] !== '\n' ? '\n' : ''
  const suffix = end < value.length && value[end] !== '\n' ? '\n' : ''
  const inserted = `${prefix}\`\`\`\n${selected}\n\`\`\`${suffix}`
  const next = `${value.slice(0, start)}${inserted}${value.slice(end)}`
  const caret = start + prefix.length + 4 + selected.length
  return { next, caret }
}

type FormulaHelperProps = {
  onInsert: (tex: string, centered: boolean) => void
  onClose: () => void
}

const keyClass =
  'rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink transition hover:border-ink-3 active:scale-95'

/** Clean "Add formula" box: type plain math like `(a + b) / 2` or `sqrt(x^2 + 1)`, see it live, tap Insert. */
export const FormulaHelper = ({ onInsert, onClose }: FormulaHelperProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [raw, setRaw] = useState('')
  const [centered, setCentered] = useState(false)
  const [more, setMore] = useState(false)

  const tex = plainMathToTex(raw)

  const insertKey = (key: QuickKey) => {
    const el = inputRef.current
    const start = el?.selectionStart ?? raw.length
    const end = el?.selectionEnd ?? raw.length
    const next = `${raw.slice(0, start)}${key.insert}${raw.slice(end)}`
    const caret = start + (key.cursor ?? key.insert.length)
    setRaw(next)
    requestAnimationFrame(() => {
      const target = inputRef.current
      if (!target) return
      target.focus()
      target.setSelectionRange(caret, caret)
    })
  }

  const commit = () => {
    if (!tex) return
    onInsert(tex, centered)
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-paper p-3">
      {/* Live preview */}
      <div className="flex min-h-[44px] items-center justify-center rounded-xl bg-surface px-3 py-2 text-center">
        {tex ? (
          <MathPreview tex={tex} display={centered} />
        ) : (
          <span className="text-[12px] text-ink-3">
            Type plain math like <span className="font-medium text-ink-2">(a + b) / 2</span> or{' '}
            <span className="font-medium text-ink-2">sqrt(x^2 + 1)</span>
          </span>
        )}
      </div>

      {/* Input */}
      <input
        ref={inputRef}
        type="text"
        autoFocus
        aria-label="Formula"
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            onClose()
          }
        }}
        placeholder="e.g. x^2 + y^2 = r^2"
        className="h-9 w-full rounded-xl border border-line bg-surface px-3 text-[13px] outline-none placeholder:text-ink-3 focus:border-ink"
      />

      {/* Minimal 1-row quick keys */}
      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_KEYS.map((k) => (
          <button key={k.label} type="button" title={k.title} onClick={() => insertKey(k)} className={keyClass}>
            {k.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMore((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-ink-2 transition hover:text-ink"
        >
          More {more ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {more ? (
        <div className="flex flex-wrap gap-1 border-t border-line pt-2">
          {EXTRA_KEYS.map((k) => (
            <button key={k.label} type="button" title={k.title} onClick={() => insertKey(k)} className={keyClass}>
              {k.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Inline vs Centered + Actions */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div className="inline-flex rounded-full bg-surface p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setCentered(false)}
            className={cn('rounded-full px-2.5 py-1 transition', !centered ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}
          >
            Inline
          </button>
          <button
            type="button"
            onClick={() => setCentered(true)}
            className={cn('rounded-full px-2.5 py-1 transition', centered ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}
          >
            Centered
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" size="sm" disabled={!tex} onClick={commit} className="disabled:opacity-40">
            Insert
          </Button>
        </div>
      </div>
    </div>
  )
}
