import { createFileRoute } from '@tanstack/react-router'
import { ClassSettingsPage } from '#/pages/class/ClassSettingsPage'

export const Route = createFileRoute('/_app/class/settings')({ component: ClassSettingsPage })
