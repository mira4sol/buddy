import { useIsDesktop } from '#/hooks/useIsDesktop'
import { FeedDesktop } from './FeedDesktop'
import { FeedMobile } from './FeedMobile'

export const FeedPage = () => (useIsDesktop() ? <FeedDesktop /> : <FeedMobile />)
