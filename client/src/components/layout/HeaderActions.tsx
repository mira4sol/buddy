import { useMyStats } from '#/hooks/me/useMe'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { NotificationsButton } from './NotificationsButton'
import { ProfileAvatarLink } from './ProfileAvatarLink'
import { SearchBox } from './SearchBox'

/** Search, coins, notifications and avatar at the top right of desktop screens. */
export const HeaderActions = () => {
  const { coins } = useMyStats()
  return (
    <>
      <SearchBox />
      <CoinBalance coins={coins} className="h-10 border border-line pl-3 pr-3.5 text-[14px] shadow-none" />
      <NotificationsButton />
      <ProfileAvatarLink />
    </>
  )
}
