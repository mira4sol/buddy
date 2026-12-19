import { createFileRoute } from '@tanstack/react-router'
import { StarsPage } from '#/pages/stars/StarsPage'

export const Route = createFileRoute('/_app/ranks/stars')({ component: StarsPage })
