import { useIsDesktop } from '#/hooks/useIsDesktop'
import { HomeDesktop } from './HomeDesktop'
import { HomeMobile } from './HomeMobile'

export const HomePage = () => (useIsDesktop() ? <HomeDesktop /> : <HomeMobile />)
