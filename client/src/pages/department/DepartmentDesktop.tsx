import { avatars, team, yourDepartment, yourSchool } from '#/lib/sample-data'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { PageTitle } from '#/components/ui/PageTitle'
import { BreadcrumbBar } from '#/pages/school/BreadcrumbBar'
import { CoursesCard } from '#/pages/school/CoursesCard'
import { DepartmentBoard } from '#/pages/school/DepartmentBoard'
import { ReadingRoomCard } from './ReadingRoomCard'

export const DepartmentDesktop = () => (
  <DesktopPage>
    <BreadcrumbBar
      back="/school"
      crumbs={[
        { label: 'Campus', to: '/campus' },
        { label: yourSchool.name, to: '/school' },
        { label: yourDepartment.name },
      ]}
    />
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="flex flex-col gap-4">
        <PageTitle eyebrow="Department" title={yourDepartment.name} />
        <div className="flex items-center gap-2.5">
          <AvatarStack srcs={avatars(team.readers)} size={28} />
          <span className="text-[13px] text-ink-2">
            {yourDepartment.coursematesHere} of your coursemates are on campus
          </span>
        </div>
        <ReadingRoomCard className="h-[420px]" />
      </section>
      <div className="flex flex-col gap-4">
        <CoursesCard />
        <DepartmentBoard />
      </div>
    </div>
  </DesktopPage>
)
