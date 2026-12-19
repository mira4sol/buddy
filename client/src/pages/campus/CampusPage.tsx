import { useIsDesktop } from '#/hooks/useIsDesktop'
import { CampusDesktop } from './CampusDesktop'
import { CampusMobile } from './CampusMobile'

export const CampusPage = () => (useIsDesktop() ? <CampusDesktop /> : <CampusMobile />)
