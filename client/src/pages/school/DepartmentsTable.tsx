import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { avatars, departments } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { Button, buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Tag } from '#/components/ui/Tag'
import { useDepartmentVisit } from './useDepartmentVisit'

const columns = 'grid grid-cols-[minmax(0,1fr)_150px_140px_120px] items-center px-5'

export const DepartmentsTable = () => {
  const visit = useDepartmentVisit()
  return (
    <Card className="overflow-hidden">
      <table className="w-full text-left">
        <thead>
          <tr className={cn(columns, 'h-12 text-[11px] text-ink-2')}>
            <th className="font-medium">Department</th>
            <th className="font-medium">Progress this week</th>
            <th className="font-medium">Here now</th>
            <th className="text-right font-medium">Seat</th>
          </tr>
        </thead>
        <tbody>
          {departments.map((department) => (
            <tr
              key={department.id}
              className={cn(columns, 'h-[66px] border-t border-line', department.yours && 'bg-hl-soft')}
            >
              <th scope="row" className="flex items-center gap-2 text-[14px] font-semibold">
                {department.name}
                {department.yours ? <Tag tone="ink">Yours</Tag> : null}
              </th>
              <td className="flex items-center gap-2.5">
                <ProgressBar pct={department.pct} className="w-[84px]" label={department.name} />
                <span className="text-[12px] text-ink-2">{percent(department.pct)}</span>
              </td>
              <td className="flex items-center gap-2.5">
                <AvatarStack
                  srcs={avatars(department.readers)}
                  size={21}
                  overlap={6}
                  ring={department.yours ? 'var(--color-hl-soft)' : '#fff'}
                />
                <span className="text-[13px] font-semibold">{department.here}</span>
              </td>
              <td className="flex justify-end">
                {department.yours ? (
                  <Link
                    to="/library"
                    className={buttonClass({ variant: 'lime', shape: 'rounded', className: 'h-10 px-4 text-[13px]' })}
                  >
                    Sit down <ArrowRight size={14} />
                  </Link>
                ) : (
                  <Button
                    variant="outline"
                    shape="rounded"
                    className="h-10 px-4 text-[13px]"
                    onClick={() => visit(department)}
                  >
                    Visit
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
