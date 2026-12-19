import { createFileRoute } from '@tanstack/react-router'
import { StarsPage } from '#/pages/stars/StarsPage'

export const Route = createFileRoute('/ranks/stars')({ component: StarsPage })
