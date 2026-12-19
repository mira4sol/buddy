import { weekItems } from '#/lib/lectures'
import type { Course, CourseWeek, LectureLinks } from '#/types/study'

/** True when a week still has the placeholder title (or none). */
export const isUntitled = (week: CourseWeek, untitled: string) => !week.title.trim() || week.title === untitled

const linkOf = (week: CourseWeek, index: number): LectureLinks =>
  week.lectures.length > 0 ? week.lectures[index] : week

/** Items (lectures, or the week itself) that have no lecture link yet. */
const missingLink = (week: CourseWeek) => weekItems(week).filter((_, i) => !linkOf(week, i).url).length

/** What a manager still has to fill in for a course. */
export const courseHealth = (course: Course, untitled: string) => {
  const titled = course.weeks.filter((w) => !isUntitled(w, untitled)).length
  const lectures = course.weeks.reduce((sum, w) => sum + w.lectures.length, 0)
  const noLink = course.weeks.reduce((sum, w) => sum + missingLink(w), 0)
  const assessments = course.weeks.filter((w) => w.assessment).length
  return { titled, weeks: course.weeks.length, lectures, noLink, assessments }
}

/** A link field is fine when empty, an http(s) URL, or a path on this site. */
export const isValidLink = (value: string) =>
  value === '' || value.startsWith('/') || (URL.canParse(value) && /^https?:$/.test(new URL(value).protocol))
