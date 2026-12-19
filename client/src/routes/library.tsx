import { createFileRoute } from '@tanstack/react-router'
import { LibraryPage } from '#/pages/library/LibraryPage'

export const Route = createFileRoute('/library')({ component: LibraryPage })
