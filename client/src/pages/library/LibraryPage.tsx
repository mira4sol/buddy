import { useIsDesktop } from '#/hooks/useIsDesktop'
import { LibraryDesktop } from './LibraryDesktop'
import { LibraryMobile } from './LibraryMobile'

export const LibraryPage = () => (useIsDesktop() ? <LibraryDesktop /> : <LibraryMobile />)
