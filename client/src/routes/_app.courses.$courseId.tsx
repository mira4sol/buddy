import { createFileRoute, notFound } from '@tanstack/react-router'
import { loadTerm } from '#/lib/guards'
import { CoursePage } from '#/pages/course/CoursePage'

const CourseRoute = () => <CoursePage courseId={Route.useParams().courseId} />

export const Route = createFileRoute('/_app/courses/$courseId')({
  loader: async ({ context, params }) => {
    const [courses] = await loadTerm({ context })
    if (!courses.some((c) => c.id === params.courseId)) throw notFound()
  },
  component: CourseRoute,
})
