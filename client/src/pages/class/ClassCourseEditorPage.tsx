import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { courseHealth } from '#/lib/courseHealth'
import { courseKindLabel, plural, shortCode } from '#/lib/labels'
import { classQueries } from '#/hooks/classes/queries'
import { useAction } from '#/hooks/useAction'
import { deleteCourse, updateCourse } from '#/services/classes.service'
import { Button, buttonClass } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { ConfirmButton } from '#/components/ui/ConfirmButton'
import { Tag } from '#/components/ui/Tag'
import { CourseForm } from './AddCourseCard'
import { ClassScreen, useActiveClass } from './ClassScreen'
import { WeekEditor } from './WeekEditor'
import type { Course, CourseInfo } from '#/types/api'

const CourseHeader = ({ classId, course }: { classId: string; course: Course }) => {
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const update = useAction(
    (info: CourseInfo) => updateCourse(classId, course.id, info),
    (saved) => ({ title: `${saved.code} saved` }),
  )
  const remove = useAction(
    async () => {
      await deleteCourse(classId, course.id)
      await navigate({ to: '/class' })
    },
    () => ({ title: `${course.code} removed` }),
  )
  const health = courseHealth(course)
  if (editing) {
    return (
      <CourseForm
        initial={{ code: course.code, title: course.title, units: course.units, kind: course.kind }}
        submitLabel="Save"
        pending={update.isPending}
        onCancel={() => setEditing(false)}
        onSubmit={(info) => update.mutate(info, { onSuccess: () => setEditing(false) })}
      />
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Tag>{courseKindLabel[course.kind]}</Tag>
          <span className="text-[12px] text-ink-2">{plural(course.units, 'unit')}</span>
        </div>
        <h2 className="mt-1 text-[20px] font-semibold leading-6">{course.title}</h2>
        <p className="mt-1 text-[12px] text-ink-2">
          {health.titled}/{health.weeks} weeks titled · {plural(health.lectures, 'lecture')} · {plural(health.assessments, 'assessment')}
          {health.noLink > 0 ? ` · ${health.noLink} without a link` : ''}
        </p>
      </div>
      <span className="flex flex-wrap gap-2">
        <ConfirmButton
          question="Remove it and everyone’s progress in it?"
          confirmLabel="Remove"
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
        >
          <Trash2 size={14} /> Remove
        </ConfirmButton>
        <Button size="sm" onClick={() => setEditing(true)}>
          <Pencil size={14} /> Edit details
        </Button>
      </span>
    </div>
  )
}

export const ClassCourseEditorPage = ({ courseId }: { courseId: string }) => {
  const klass = useActiveClass()
  const { data: courses } = useSuspenseQuery(classQueries.courses(klass.id))
  const course = courses.find((c) => c.id === courseId)
  const back = (
    <Link to="/class" className={buttonClass({ variant: 'outline' })}>
      <ArrowLeft size={16} /> Courses
    </Link>
  )
  if (!course) {
    return (
      <ClassScreen title="Course not found" actions={back}>
        <Card className="p-10 text-center text-[14px] text-ink-2">
          This class has no such course this semester. It may have been removed.
        </Card>
      </ClassScreen>
    )
  }
  return (
    <ClassScreen title={shortCode(course.code)} actions={back}>
      <Card className="p-5">
        <CourseHeader classId={klass.id} course={course} />
      </Card>
      <section aria-labelledby="weeks-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="weeks-heading" className="text-[20px] font-semibold">
            Weeks
          </h2>
          <span className="text-[12px] text-ink-2">Changes show to students as soon as you save a week.</span>
        </div>
        <ol className="flex flex-col gap-2.5">
          {course.weeks.map((week) => (
            <WeekEditor
              key={week.week}
              classId={klass.id}
              course={course}
              week={week}
              isCurrent={week.week === klass.term?.currentWeek}
              defaults={klass}
            />
          ))}
        </ol>
      </section>
    </ClassScreen>
  )
}
