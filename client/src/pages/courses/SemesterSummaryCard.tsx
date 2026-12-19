import { formatShortDay, percent } from '#/lib/date'
import { cn } from '#/lib/cn'
import { termName } from '#/lib/labels'
import { ProgressRing } from '#/components/ui/ProgressRing'
import type { TermView } from '#/hooks/study/useTerm'

type SemesterSummaryCardProps = { term: TermView; className?: string }

/** Dark strip on the Courses page: semester read, weeks, units, behind count. */
export const SemesterSummaryCard = ({ term: t, className }: SemesterSummaryCardProps) => {
  const behind = t.summaries.filter((s) => s.status === 'behind').length
  const facts = [
    { label: 'Weeks done', value: `${t.weeksDone}/${t.weeksTotal}` },
    { label: 'Read up to', value: t.readWeek > 0 ? `Wk ${t.readWeek}` : '–' },
    { label: 'Units', value: String(t.totalUnits) },
    { label: 'Behind', value: String(behind) },
  ]
  return (
    <section
      aria-label="Semester progress"
      className={cn('flex flex-wrap items-center gap-x-8 gap-y-4 rounded-[24px] bg-ink p-5 text-white shadow-dark-card lg:p-6', className)}
    >
      <div className="flex items-center gap-4">
        <ProgressRing pct={t.termPct} size={64} stroke={7} color="var(--color-hl)" track="var(--color-track-dark)">
          <span className="text-[15px] font-bold">{percent(t.termPct)}</span>
        </ProgressRing>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[.06em] text-white/55">
            {t.currentWeek > 0
              ? `${termName(t)} · Week ${t.currentWeek} of ${t.weeks}`
              : `${termName(t)} · Starts ${formatShortDay(t.startsOn)}`}
          </div>
          <div className="text-[20px] font-bold leading-6">{percent(t.termPct)} of the semester read</div>
        </div>
      </div>
      <dl className="grid w-full grid-cols-4 gap-2 lg:ml-auto lg:w-auto lg:gap-8">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="text-[11px] text-white/55">{f.label}</dt>
            <dd className={cn('text-[18px] font-bold', f.label === 'Behind' && behind > 0 && 'text-[#ff8a7a]')}>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
