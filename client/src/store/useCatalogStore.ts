import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { myClass } from '#/lib/sample-admin'
import { courses as sampleCourses, defaultAssessment, term } from '#/lib/sample-courses'
import type { Course, CourseWeek } from '#/types/study'

export type CourseInfo = Pick<Course, 'code' | 'title' | 'units' | 'kind'>

/** Title a new course's weeks start with, until a manager names them. */
export const UNTITLED_WEEK = 'Title coming soon'

type CatalogState = {
  /** Each class's courses this semester (class = department). */
  catalog: Partial<Record<string, Array<Course>>>
  addCourse: (department: string, info: CourseInfo) => Course
  updateCourse: (department: string, courseId: string, info: CourseInfo) => void
  removeCourse: (department: string, courseId: string) => void
  /** Replaces one week (1-based) of a course. */
  saveWeek: (department: string, courseId: string, week: number, data: CourseWeek) => void
}

const slug = (code: string) =>
  code
    .toLowerCase()
    .replace(/^miva-/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const mapCourse = (
  catalog: CatalogState['catalog'],
  department: string,
  courseId: string,
  fn: (course: Course) => Course,
) => ({ catalog: { ...catalog, [department]: (catalog[department] ?? []).map((c) => (c.id === courseId ? fn(c) : c)) } })

/**
 * The course catalogue: courses, their weeks, week titles and lectures.
 * Class reps and managers edit it in the Class console; the student app reads
 * it. Kept in localStorage for the sample session; the API replaces this.
 */
export const useCatalogStore = create<CatalogState>()(
  persist(
    (set, get) => ({
      catalog: { [myClass]: sampleCourses },
      addCourse: (department, info) => {
        const taken = new Set((get().catalog[department] ?? []).map((c) => c.id))
        let id = slug(info.code) || 'course'
        while (taken.has(id)) id = `${id}-2`
        const course: Course = {
          ...info,
          id,
          // New courses get the usual assessments after weeks 4 and 9.
          weeks: Array.from({ length: term.weeks }, (_, i) => ({
            title: UNTITLED_WEEK,
            lectures: [],
            assessment: defaultAssessment(i + 1),
          })),
        }
        set((s) => ({ catalog: { ...s.catalog, [department]: [...(s.catalog[department] ?? []), course] } }))
        return course
      },
      updateCourse: (department, courseId, info) =>
        set((s) => mapCourse(s.catalog, department, courseId, (c) => ({ ...c, ...info }))),
      removeCourse: (department, courseId) =>
        set((s) => ({
          catalog: { ...s.catalog, [department]: (s.catalog[department] ?? []).filter((c) => c.id !== courseId) },
        })),
      saveWeek: (department, courseId, week, data) =>
        set((s) =>
          mapCourse(s.catalog, department, courseId, (c) => ({
            ...c,
            weeks: c.weeks.map((w, i) => (i === week - 1 ? data : w)),
          })),
        ),
    }),
    {
      name: 'quad-sample-catalog',
      storage: createJSONStorage(() => localStorage),
      // v2 added assessments: older saved catalogues start again from the sample.
      version: 2,
      migrate: () => ({ catalog: { [myClass]: sampleCourses } }),
    },
  ),
)

const NO_COURSES: Array<Course> = []

/** A class's courses (stable empty list when it has none). */
export const useClassCourses = (department: string) => useCatalogStore((s) => s.catalog[department] ?? NO_COURSES)

/** The signed-in student's courses this semester. */
export const useMyCourses = () => useClassCourses(myClass)

/** Look a course up outside React (route loaders). */
export const findCourse = (department: string, courseId: string) =>
  useCatalogStore.getState().catalog[department]?.find((c) => c.id === courseId)
