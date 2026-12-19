import { cn } from '#/lib/cn'
import { shortCode } from '#/lib/labels'
import { useToggleItem } from '#/hooks/study/useToggleItem'
import { LectureLinks } from './LectureLinks'
import { WeekCheck } from './WeekCheck'
import type { Course, CourseWeek, Ticks } from '#/types/api'

type LectureTickProps = {
  course: Course
  week: CourseWeek
  /** Position of the lecture in its week. */
  index: number
  ticks: Ticks
  /** Lime ring: this is for now. */
  due: boolean
  /** Softer text for weeks still to come. */
  muted?: boolean
  /** Tick box before the text (Home) instead of after it (course page). */
  checkFirst?: boolean
}

/** One lecture: topic, links and its tick box. A week that is only a title shows just links and the box. */
export const LectureTick = ({ course, week, index, ticks, due, muted = false, checkFirst = false }: LectureTickProps) => {
  const toggle = useToggleItem()
  const lecture = week.lectures[index]
  const done = lecture.id in ticks
  const title = lecture.title ?? week.title ?? `Week ${week.week}`
  const weekLabel = `${shortCode(course.code)} week ${week.week}`
  const check = (
    <WeekCheck
      done={done}
      due={due && !done}
      label={`${weekLabel}: ${title}`}
      onToggle={() =>
        toggle({
          itemId: lecture.id,
          done: !done,
          label: week.lectures.length > 1 ? `${shortCode(course.code)} lecture ${index + 1} of ${week.lectures.length}` : weekLabel,
          weekLabel,
        })
      }
      className={checkFirst ? '-ml-1' : undefined}
    />
  )
  return (
    <li className={cn('flex items-start', checkFirst ? 'gap-1' : '-mr-1.5 gap-2')}>
      {checkFirst ? check : null}
      <div className={cn('min-w-0 flex-1 pb-2', lecture.title ? 'pt-[13px]' : 'pt-2')}>
        {lecture.title ? (
          <div className={cn('text-[14px] leading-[18px]', done ? 'text-ink-3 line-through decoration-ink-3/60' : muted && 'text-ink-2')}>
            {!checkFirst && week.lectures.length > 1 ? (
              <span className="mr-1.5 text-[11px] font-semibold text-ink-3">L{index + 1}</span>
            ) : null}
            {lecture.title}
          </div>
        ) : null}
        {!lecture.title && !lecture.url && !lecture.pdfUrl && !lecture.pdfFileUrl ? (
          <p className="pt-1.5 text-[12px] text-ink-3">No link yet. Tick it once you’ve read the week.</p>
        ) : null}
        <LectureLinks lecture={lecture} title={title} className={lecture.title ? 'mt-1.5' : undefined} />
      </div>
      {checkFirst ? null : check}
    </li>
  )
}
