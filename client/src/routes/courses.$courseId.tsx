import { createFileRoute, notFound } from '@tanstack/react-router'
import { courseById } from '#/lib/sample-courses'
import { CoursePage } from '#/pages/course/CoursePage'

const CourseRoute = () => <CoursePage course={Route.useLoaderData()} />

export const Route = createFileRoute('/courses/$courseId')({
  loader: ({ params }) => {
    const course = courseById(params.courseId)
    if (!course) throw notFound()
    return course
  },
  component: CourseRoute,
})
