import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { courseHealth } from '#/lib/catalog'
import { termWeek } from '#/lib/date'
import { term } from '#/lib/sample-courses'
import { useToday } from '#/hooks/useToday'
import { UNTITLED_WEEK, useCatalogStore, useClassCourses } from '#/store/useCatalogStore'
import { useToastStore } from '#/store/useToastStore'
import { buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Tag } from '#/components/ui/Tag'
import { CourseForm } from './AddCourseCard'
import { ClassScreen, useActiveClass } from './ClassScreen'
import { WeekEditor } from './WeekEditor'

export const ClassCourseEditorPage = ({ courseId }: { courseId: string }) => {
  const department = useActiveClass()
  const courses = useClassCourses(department)
  const course = courses.find((c) => c.id === courseId)
  const updateCourse = useCatalogStore((s) => s.updateCourse)
  const removeCourse = useCatalogStore((s) => s.removeCourse)
  const saveWeek = useCatalogStore((s) => s.saveWeek)
  const show = useToastStore((s) => s.show)
  const navigate = useNavigate()
  const today = useToday()
  const [editingInfo, setEditingInfo] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const currentWeek = Math.min(term.weeks, Math.max(1, termWeek(term.startDay, today)))

  const back = (
    <Link to="/class" className={buttonClass({ variant: 'outline' })}>
      <ArrowLeft size={16} /> Courses
    </Link>
  )

  if (!course) {
    return (
      <ClassScreen title="Course not found" actions={back}>
        <Card className="p-10 text-center text-[14px] text-ink-2">
          {department} has no course with this link. It may have been removed.
        </Card>
      </ClassScreen>
    )
  }

  const health = courseHealth(course, UNTITLED_WEEK)

  return (
    <ClassScreen title={course.code.replace('MIVA-', '')} actions={back}>
      <Card className="p-5">
        {editingInfo ? (
          <CourseForm
            initial={{ code: course.code, title: course.title, units: course.units, kind: course.kind }}
            takenCodes={courses.filter((c) => c.id !== course.id).map((c) => c.code)}
            submitLabel="Save"
            onCancel={() => setEditingInfo(false)}
            onSubmit={(info) => {
              updateCourse(department, course.id, info)
              setEditingInfo(false)
              show({ title: `${info.code} saved` })
            }}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Tag>{course.kind === 'CORE' ? 'Core' : 'Elective'}</Tag>
                <span className="text-[12px] text-ink-2">
                  {course.units} units · {department}
                </span>
              </div>
              <h2 className="mt-1 text-[20px] font-semibold leading-6">{course.title}</h2>
              <p className="mt-1 text-[12px] text-ink-2">
                {health.titled}/{health.weeks} weeks titled · {health.lectures} lectures · {health.assessments} assessments
                {health.noLink > 0 ? ` · ${health.noLink} without a lecture link` : ' · every item linked'}
              </p>
            </div>
            {confirmRemove ? (
              <span className="flex items-center gap-2">
                <span className="text-[12px] font-semibold text-behind">Remove for every student?</span>
                <button type="button" onClick={() => setConfirmRemove(false)} className={buttonClass({ variant: 'outline', size: 'sm' })}>
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeCourse(department, course.id)
                    show({ title: `${course.code} removed`, sub: department })
                    void navigate({ to: '/class' })
                  }}
                  className={buttonClass({ variant: 'behind', size: 'sm' })}
                >
                  Remove
                </button>
              </span>
            ) : (
              <span className="flex gap-2">
                <button type="button" onClick={() => setConfirmRemove(true)} className={buttonClass({ variant: 'outline', size: 'sm' })}>
                  <Trash2 size={14} /> Remove
                </button>
                <button type="button" onClick={() => setEditingInfo(true)} className={buttonClass({ variant: 'ink', size: 'sm' })}>
                  <Pencil size={14} /> Edit details
                </button>
              </span>
            )}
          </div>
        )}
      </Card>

      <section aria-labelledby="weeks-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 id="weeks-heading" className="text-[20px] font-semibold">
            Weeks
          </h2>
          <span className="text-[12px] text-ink-2">Changes show to students as soon as you save a week.</span>
        </div>
        <ol className="flex flex-col gap-2.5">
          {course.weeks.map((w, i) => (
            <WeekEditor
              key={i}
              week={i + 1}
              data={w}
              assessmentNumber={course.weeks.slice(0, i).filter((x) => x.assessment).length + 1}
              isCurrent={i + 1 === currentWeek}
              onSave={(data) => {
                saveWeek(department, course.id, i + 1, data)
                show({ title: `Week ${i + 1} saved`, sub: `${course.code.replace('MIVA-', '')} · ${data.title}` })
              }}
            />
          ))}
        </ol>
      </section>
    </ClassScreen>
  )
}
