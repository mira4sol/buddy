import { departments } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'

const top = [...departments].sort((a, b) => b.pct - a.pct).slice(0, 4)

/** This week's department ranking inside your school. */
export const DepartmentBoard = () => (
  <Card className="p-5">
    <div className="flex items-baseline justify-between">
      <h2 className="text-[17px] font-semibold">Department board</h2>
      <span className="text-[11px] text-ink-2">This week</span>
    </div>
    <ol className="mt-3 flex flex-col gap-3">
      {top.map((department, i) => (
        <li key={department.id} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[12px]">
            <span className={cn(department.yours && 'font-semibold')}>
              {i + 1} {department.name}
            </span>
            <span className="font-semibold text-ink-2">{percent(department.pct)}</span>
          </div>
          <ProgressBar
            pct={department.pct}
            height={7}
            fillClassName={department.yours ? 'bg-hl ring-1 ring-inset ring-ink' : 'bg-ink'}
            label={department.name}
          />
        </li>
      ))}
    </ol>
  </Card>
)
