import { createFileRoute } from '@tanstack/react-router'
import { CampusPage } from '#/pages/campus/CampusPage'

export const Route = createFileRoute('/campus')({ component: CampusPage })
