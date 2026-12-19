import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react'
import { departments, img, yourSchool } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { percent } from '#/lib/date'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { useDepartmentVisit } from './useDepartmentVisit'

export const SchoolMobile = () => {
  const visit = useDepartmentVisit()
  return (
    <div className="animate-screen-in">
      <div className="relative h-[calc(env(safe-area-inset-top)+266px)]">
        <img src={img('school.jpg')} alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-ink/80" />
        <Link
          to="/campus"
          aria-label="Back to campus"
          className="absolute left-5 top-[calc(env(safe-area-inset-top)+24px)] flex size-[38px] items-center justify-center rounded-full bg-ink/45 text-white backdrop-blur"
        >
          <ChevronLeft size={20} strokeWidth={2.2} />
        </Link>
        <div className="absolute bottom-5 left-5 text-white">
          <h1 className="text-[28px] font-bold tracking-[-0.6px]">{yourSchool.name}</h1>
          <div className="text-[13px] text-white/80">
            {yourSchool.departments} departments · {yourSchool.here} on campus now
          </div>
        </div>
      </div>

      <MobileScreen className="animate-none pt-4">
        <Card className="flex items-center gap-2.5 rounded-2xl p-3">
          <Trophy size={18} />
          <span className="text-[13px] font-medium">{yourSchool.boardPlace} on this week’s board</span>
        </Card>
        <Eyebrow>Departments</Eyebrow>
        <Card className="overflow-hidden">
          {departments.map((department, i) => (
            <button
              key={department.id}
              type="button"
              onClick={() => visit(department)}
              className={cn(
                'flex w-full items-center gap-3 px-4 py-3 text-left',
                i > 0 && 'border-t border-line',
                department.yours && 'bg-hl-soft',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[15px] font-semibold">
                  {department.name}
                  {department.yours ? (
                    <Pill dot className="py-0.5">
                      Yours
                    </Pill>
                  ) : null}
                </span>
                <span className="mt-1.5 flex items-center gap-2">
                  <ProgressBar pct={department.pct} className="w-[150px]" label={department.name} />
                  <span className="whitespace-nowrap text-[12px] text-ink-2">{percent(department.pct)} this week</span>
                </span>
              </span>
              <span className="text-right">
                <span className="block text-[15px] font-semibold">{department.here}</span>
                <span className="block text-[12px] text-ink-2">here</span>
              </span>
              <ChevronRight size={18} className="text-ink-3" />
            </button>
          ))}
        </Card>
      </MobileScreen>
    </div>
  )
}
