import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { avatars, coursesAtTables, team, yourDepartment, yourSchool } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { BackLink } from '#/components/ui/BackLink'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { PageTitle } from '#/components/ui/PageTitle'
import { ReadingRoomCard } from './ReadingRoomCard'

export const DepartmentMobile = () => (
  <MobileScreen>
    <BackLink to="/school" label={yourSchool.name} />
    <PageTitle eyebrow="Department" title={yourDepartment.name} />
    <div className="flex items-center gap-2.5">
      <AvatarStack srcs={avatars(team.readers)} size={28} />
      <span className="text-[13px] text-ink-2">
        {yourDepartment.coursematesHere} of your coursemates are on campus
      </span>
    </div>
    <ReadingRoomCard />
    <Eyebrow>Your courses this semester</Eyebrow>
    <Card className="overflow-hidden">
      {coursesAtTables.map((course, i) => (
        <Link
          key={course.name}
          to="/library"
          className={cn('flex w-full items-center gap-3 px-4 py-3 text-left', i > 0 && 'border-t border-line')}
        >
          <span className="flex-1">
            <span className="block text-[15px] font-semibold">{course.name}</span>
            <span className="block text-[12px] text-ink-2">{course.atTables} at tables now</span>
          </span>
          <ChevronRight size={18} className="text-ink-3" />
        </Link>
      ))}
    </Card>
  </MobileScreen>
)
