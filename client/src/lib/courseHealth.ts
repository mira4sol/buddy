import type { Course, CourseWeek } from '#/types/api'

/** Lectures and assessments of a week that have no link at all. */
export const unlinkedIn = (week: CourseWeek) =>
  week.title === null
    ? 0
    : week.lectures.filter((l) => !l.url && !l.pdfUrl && !l.pdfFileUrl).length + week.assessments.filter((a) => !a.url).length

/** How complete a course is, for the class console. */
export const courseHealth = (course: Course) => ({
  weeks: course.weeks.length,
  titled: course.weeks.filter((w) => w.title !== null).length,
  lectures: course.weeks.reduce((sum, w) => sum + (w.title === null ? 0 : w.lectures.length), 0),
  assessments: course.weeks.reduce((sum, w) => sum + w.assessments.length, 0),
  noLink: course.weeks.reduce((sum, w) => sum + unlinkedIn(w), 0),
})
