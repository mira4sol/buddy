import { createFileRoute } from '@tanstack/react-router'
import { ClassModeratorsPage } from '#/pages/class/ClassModeratorsPage'

export const Route = createFileRoute('/_app/class/moderators')({ component: ClassModeratorsPage })
