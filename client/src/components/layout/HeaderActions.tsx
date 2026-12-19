import { Bell, Search } from 'lucide-react'
import { useStudyStore } from '#/store/useStudyStore'
import { CoinBalance } from '#/components/ui/CoinBalance'
import { IconButton } from '#/components/ui/IconButton'
import { ProfileAvatarLink } from './ProfileAvatarLink'

/** Search, coins, notifications and avatar at the top right of desktop screens. */
export const HeaderActions = () => {
  const coins = useStudyStore((s) => s.coins)
  return (
    <>
      <label className="flex h-10 w-[323px] items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-ink-2">
        <Search size={16} aria-hidden />
        <span className="sr-only">Search</span>
        <input
          type="search"
          placeholder="Search courses, people, notes"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-2"
        />
      </label>
      <CoinBalance coins={coins} className="h-10 border border-line pl-3 pr-3.5 text-[14px] shadow-none" />
      <IconButton label="Notifications" size={40} className="border border-line">
        <Bell size={17} />
      </IconButton>
      <ProfileAvatarLink />
    </>
  )
}
