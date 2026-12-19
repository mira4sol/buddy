import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, BookOpen, CalendarRange, Link2Off, ListChecks, Plus } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { courseHealth } from '#/lib/courseHealth'
import { courseKindLabel, plural, shortCode, subjectCode, termName } from '#/lib/labels'
import { classQueries } from '#/hooks/classes/queries'
import { Button, buttonClass } from '#/components/ui/Button'
import { EmptyState } from '#/components/ui/EmptyState'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { StatCard } from '#/components/ui/StatCard'
import { Tag } from '#/components/ui/Tag'
import { AddCourseCard } from './AddCourseCard'
import { ClassScreen, useActiveClass } from './ClassScreen'

export const ClassCoursesPage = () => {
  const klass = useActiveClass()
  const { data: courses } = useSuspenseQuery(classQueries.courses(klass.id))
  const [adding, setAdding] = useState(false)
  const health = courses.map((course) => ({ course, ...courseHealth(course) }))
  const sum = (key: 'titled' | 'weeks' | 'lectures' | 'noLink') => health.reduce((s, h) => s + h[key], 0)

  if (!klass.term) {
    return (
      <ClassScreen title="Courses">
        <EmptyState
          icon={CalendarRange}
          title="Set the semester first"
          action={
            <Link to="/class/settings" className={buttonClass()}>
              Open settings
            </Link>
          }
        >
          Courses belong to a semester. Add one in settings and make it active.
        </EmptyState>
      </ClassScreen>
    )
  }

  return (
    <ClassScreen
      title="Courses"
      actions={
        adding ? null : (
          <Button onClick={() => setAdding(true)}>
            <Plus size={16} /> Add course
          </Button>
        )
      }
    >
      <p className="text-[13px] text-ink-2">
        {termName(klass.term)} · {klass.term.session}
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard icon={BookOpen} value={courses.length} caption={`Courses · ${plural(courses.reduce((s, c) => s + c.units, 0), 'unit')}`} />
        <StatCard icon={CalendarRange} value={`${sum('titled')}/${sum('weeks')}`} caption="Weeks with a title" />
        <StatCard icon={ListChecks} value={sum('lectures')} caption="Lectures" />
        <StatCard icon={Link2Off} value={sum('noLink')} caption="Items without a link" />
      </div>

      {adding ? <AddCourseCard classId={klass.id} weeks={klass.term.weeks} onClose={() => setAdding(false)} /> : null}

      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses this semester yet">
          Add this semester’s courses, then give each week a title and its lecture topics. Students see them on Home and
          Courses straight away.
        </EmptyState>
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
                        <span className="text-[13px] font-semibold text-ink-2">{shortCode(course.code)}</span>
                        <Tag>{courseKindLabel[course.kind]}</Tag>
                      </span>
                      <span className="mt-0.5 block text-[15px] font-semibold leading-5">{course.title}</span>
                    </span>
                    <Tag className={cn(complete ? 'bg-hl text-ink' : 'bg-surface-2 text-ink-2')}>{complete ? 'Complete' : 'Needs work'}</Tag>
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
                      {plural(course.units, 'unit')} · {plural(lectures, 'lecture')} · {plural(assessments, 'assessment')}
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
