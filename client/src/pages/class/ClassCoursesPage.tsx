import { Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen, CalendarRange, Link2Off, ListChecks, Plus } from 'lucide-react'
import { useState } from 'react'
import { courseHealth } from '#/lib/catalog'
import { cn } from '#/lib/cn'
import { UNTITLED_WEEK, useClassCourses } from '#/store/useCatalogStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { StatCard } from '#/components/ui/StatCard'
import { Tag } from '#/components/ui/Tag'
import { subjectCode } from '#/pages/courses/CourseCard'
import { AddCourseCard } from './AddCourseCard'
import { ClassScreen, useActiveClass } from './ClassScreen'

export const ClassCoursesPage = () => {
  const department = useActiveClass()
  const courses = useClassCourses(department)
  const [adding, setAdding] = useState(false)
  const health = courses.map((course) => ({ course, ...courseHealth(course, UNTITLED_WEEK) }))
  const sum = (key: 'titled' | 'weeks' | 'lectures' | 'noLink') => health.reduce((s, h) => s + h[key], 0)

  return (
    <ClassScreen
      title="Courses"
      actions={
        adding ? null : (
          <button type="button" onClick={() => setAdding(true)} className={buttonClass({ variant: 'ink' })}>
            <Plus size={16} /> Add course
          </button>
        )
      }
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={BookOpen} value={courses.length} caption={`Courses · ${courses.reduce((s, c) => s + c.units, 0)} units`} />
        <StatCard icon={CalendarRange} value={`${sum('titled')}/${sum('weeks')}`} caption="Weeks with a title" />
        <StatCard icon={ListChecks} value={sum('lectures')} caption="Lecture topics" />
        <StatCard icon={Link2Off} value={sum('noLink')} caption="Items without a lecture link" />
      </div>

      {adding ? <AddCourseCard department={department} onClose={() => setAdding(false)} /> : null}

      {courses.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-hl">
            <BookOpen size={22} />
          </span>
          <h2 className="text-[17px] font-semibold">{department} has no courses yet</h2>
          <p className="max-w-[360px] text-[13px] text-ink-2">
            Add this semester’s courses, then give each week a title and its lecture topics. Students see them on
            Home and Courses straight away.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 lg:gap-4">
          {health.map(({ course, titled, weeks, lectures, noLink, assessments }) => {
            const complete = titled === weeks && noLink === 0
            return (
              <li key={course.id}>
                <Link
                  to="/class/courses/$courseId"
                  params={{ courseId: course.id }}
                  className="flex h-full flex-col gap-4 rounded-[22px] bg-surface p-4 shadow-card transition hover:-translate-y-0.5 lg:p-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-[13px] font-bold text-hl">
                      {subjectCode(course.code)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-ink-2">{course.code.replace('MIVA-', '')}</span>
                        <Tag>{course.kind === 'CORE' ? 'Core' : 'Elective'}</Tag>
                      </span>
                      <span className="mt-0.5 block text-[15px] font-semibold leading-5">{course.title}</span>
                    </span>
                    <Tag className={cn(complete ? 'bg-hl text-ink' : 'bg-surface-2 text-ink-2')}>
                      {complete ? 'Complete' : 'Needs work'}
                    </Tag>
                  </div>
                  <div>
                    <div className="mb-1.5 flex justify-between text-[12px]">
                      <span className="text-ink-2">Weeks titled</span>
                      <span className="font-semibold">
                        {titled}/{weeks}
                      </span>
                    </div>
                    <ProgressBar pct={weeks ? titled / weeks : 0} label={`${course.code} weeks titled`} />
                  </div>
                  <div className="mt-auto flex items-center justify-between text-[12px] text-ink-2">
                    <span>
                      {course.units} units · {lectures} lectures · {assessments} assessments
                      {noLink > 0 ? <span className="text-behind"> · {noLink} without a link</span> : null}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-ink">
                      Edit weeks <ArrowRight size={14} />
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </ClassScreen>
  )
}
