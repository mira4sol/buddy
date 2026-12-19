import { createFileRoute } from '@tanstack/react-router'
import { RanksPage } from '#/pages/ranks/RanksPage'

export const Route = createFileRoute('/ranks/')({ component: RanksPage })
