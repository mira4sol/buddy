import type { CourseWeek, Lecture } from '#/types/study'

/**
 * The tickable items of a week: its lectures, or, for a week that is just a
 * title, the week itself as one item (with the week's own links).
 */
export const weekItems = (week: CourseWeek): Array<Lecture> =>
  week.lectures.length > 0
    ? week.lectures
    : [{ title: week.title, kind: week.kind ?? 'video_lecture', url: week.url, pdf_url: week.pdf_url, pdf_file_url: week.pdf_file_url }]
