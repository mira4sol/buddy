import { createFileRoute, notFound } from '@tanstack/react-router'
import { myClass } from '#/lib/sample-admin'
import { findCourse, useCatalogStore } from '#/store/useCatalogStore'
import { CoursePage } from '#/pages/course/CoursePage'

// Reads the course live from the catalogue, so a manager's edits show at once.
const CourseRoute = () => {
  const { courseId } = Route.useParams()
  const course = useCatalogStore((s) => s.catalog[myClass]?.find((c) => c.id === courseId))
  if (!course) throw notFound()
  return <CoursePage course={course} />
}

export const Route = createFileRoute('/courses/$courseId')({
  loader: ({ params }) => {
    if (!findCourse(myClass, params.courseId)) throw notFound()
  },
  component: CourseRoute,
})
