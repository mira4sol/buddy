import { useState } from 'react'
import { cn } from '#/lib/cn'

export type ColumnDatum = {
  /** Axis label (keep it short: "Mon", "W3"). */
  label: string
  value: number
  /** Tooltip heading, e.g. the full date. */
  detail: string
}

type ColumnChartProps = {
  data: Array<ColumnDatum>
  /** What one unit is, for the tooltip and table: "students". */
  unit: string
  /** Accessible name of the chart. */
  title: string
  height?: number
  /** Lime for the last column (today / this week); the rest are ink. */
  highlightLast?: boolean
  /** Show every nth axis label so they never collide. */
  labelEvery?: number
  className?: string
}

const niceMax = (max: number) => {
  if (max <= 2) return 2
  const step = 10 ** Math.floor(Math.log10(max))
  const top = Math.ceil(max / step) * step
  // Even, so the middle gridline is a whole number too.
  return top % 2 === 0 ? top : top + 1
}

/**
 * One-series column chart: thin columns with 4px rounded tops, a recessive
 * grid, a hover/focus tooltip per column and a hidden table for screen readers.
 */
export const ColumnChart = ({
  data,
  unit,
  title,
  height = 180,
  highlightLast = false,
  labelEvery = 1,
  className,
}: ColumnChartProps) => {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(...data.map((d) => d.value)))
  const ticks = [max, max / 2, 0]
  return (
    <figure className={cn('m-0', className)}>
      <div className="flex gap-3">
        <div aria-hidden className="flex flex-col justify-between pb-6 text-right text-[10px] text-ink-3" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
              {Math.round(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: height - 24 }}>
            {ticks.map((t) => (
              <span key={t} className="h-px w-full bg-line" />
            ))}
          </div>
          <ol aria-hidden className="relative flex items-end gap-[3px]" style={{ height: height - 24 }}>
            {data.map((d, i) => {
              const last = i === data.length - 1
              const active = hover === i
              return (
                <li
                  key={d.detail}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  className="group relative flex h-full flex-1 items-end justify-center"
                >
                  <span
                    className={cn(
                      'w-full max-w-[26px] rounded-t-[4px] transition-colors',
                      highlightLast && last ? 'bg-hl ring-1 ring-inset ring-ink/15' : 'bg-ink',
                      hover !== null && !active && 'opacity-40',
                    )}
                    style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
                  />
                  {active ? (
                    <span className="absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-center text-white shadow-toast">
                      <span className="block text-[10px] text-white/60">{d.detail}</span>
                      <span className="block text-[13px] font-semibold">
                        {d.value} {unit}
                      </span>
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ol>
          <ol aria-hidden className="flex h-6 items-end gap-[3px]">
            {data.map((d, i) => (
              <li key={d.detail} className="flex-1 text-center text-[10px] text-ink-3">
                {i % labelEvery === labelEvery - 1 || i === data.length - 1 ? d.label : ''}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.detail}>
              <th scope="row">{d.detail}</th>
              <td>
                {d.value} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
