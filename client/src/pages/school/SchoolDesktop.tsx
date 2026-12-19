import { Trophy } from 'lucide-react'
import { img, yourSchool } from '#/lib/sample-data'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { BreadcrumbBar } from './BreadcrumbBar'
import { CoursesCard } from './CoursesCard'
import { DepartmentBoard } from './DepartmentBoard'
import { DepartmentsTable } from './DepartmentsTable'

export const SchoolDesktop = () => (
  <DesktopPage className="gap-0">
    <BreadcrumbBar back="/campus" crumbs={[{ label: 'Campus', to: '/campus' }, { label: yourSchool.name }]} />

    <div className="relative mt-4 h-[232px] overflow-hidden rounded-[24px]">
      <img src={img('school.jpg')} alt="" className="absolute inset-0 size-full object-cover object-[center_22%]" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink/75" />
      <div className="absolute bottom-6 left-6 text-white">
        <h1 className="text-[34px] font-bold leading-[41px] tracking-[-0.8px]">{yourSchool.name}</h1>
        <div className="text-[13px] text-white/80">
          {yourSchool.departments} departments · {yourSchool.here} on campus now · open until {yourSchool.openUntil}
        </div>
      </div>
      <span className="absolute bottom-6 right-6 flex h-8 items-center gap-1.5 rounded-full bg-surface px-3 text-[12px] font-semibold">
        <Trophy size={14} />
        {yourSchool.boardPlace} on this week’s board
      </span>
    </div>

    <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-semibold">
          Departments <span className="ml-1.5 text-[12px] font-normal text-ink-2">Pick a reading room and sit down</span>
        </h2>
        <DepartmentsTable />
      </section>
      <div className="flex flex-col gap-4">
        <CoursesCard />
        <DepartmentBoard />
      </div>
    </div>
  </DesktopPage>
)
