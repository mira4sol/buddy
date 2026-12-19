import { useIsDesktop } from '#/hooks/useIsDesktop'
import { RanksDesktop } from './RanksDesktop'
import { RanksMobile } from './RanksMobile'

export const RanksPage = () => (useIsDesktop() ? <RanksDesktop /> : <RanksMobile />)
