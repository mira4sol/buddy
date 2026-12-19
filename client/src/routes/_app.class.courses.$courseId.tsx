import { createFileRoute } from '@tanstack/react-router'
import { ClassCourseEditorPage } from '#/pages/class/ClassCourseEditorPage'

const EditorRoute = () => <ClassCourseEditorPage courseId={Route.useParams().courseId} />

export const Route = createFileRoute('/_app/class/courses/$courseId')({ component: EditorRoute })
