import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { coursesAtTables } from '#/lib/sample-data'
import { Card } from '#/components/ui/Card'
import { Eyebrow } from '#/components/ui/Eyebrow'

/** "Your courses this semester" with how many are reading each right now. */
export const CoursesCard = () => (
  <Card className="px-5 pb-3 pt-4">
    <Eyebrow className="text-[10px]">Your courses this semester</Eyebrow>
    <ul className="mt-1.5">
      {coursesAtTables.map((course) => (
        <li key={course.name}>
          <Link to="/library" className="flex items-center gap-3 py-2">
            <span className="flex-1">
              <span className="block text-[14px] font-semibold leading-[18px]">{course.name}</span>
              <span className="block text-[11px] leading-[14px] text-ink-2">{course.atTables} at tables now</span>
            </span>
            <ChevronRight size={16} className="text-ink-2" />
          </Link>
        </li>
      ))}
    </ul>
  </Card>
)
