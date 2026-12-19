import { useIsDesktop } from '#/hooks/useIsDesktop'
import { SchoolDesktop } from './SchoolDesktop'
import { SchoolMobile } from './SchoolMobile'

export const SchoolPage = () => (useIsDesktop() ? <SchoolDesktop /> : <SchoolMobile />)
