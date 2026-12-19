import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { MessageSquareText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { feedQueries } from '#/hooks/feed/queries'
import { meQueries } from '#/hooks/me/queries'
import { useMe } from '#/hooks/me/useMe'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { markFeedSeen } from '#/services/feed.service'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import { Button } from '#/components/ui/Button'
import { EmptyState } from '#/components/ui/EmptyState'
import { PageTitle } from '#/components/ui/PageTitle'
import { SegmentedControl } from '#/components/ui/SegmentedControl'
import { Skeleton } from '#/components/ui/Skeleton'
import { ProfileSummaryCard } from '#/pages/me/ProfileSummaryCard'
import { GroupBoardCard } from '#/pages/ranks/GroupBoardCard'
import { Composer } from './Composer'
import { PostCard } from './PostCard'
import type { FeedScope } from '#/types/api'

const scopes = [
  { value: 'class', label: 'My class' },
  { value: 'group', label: 'My team' },
] as const satisfies ReadonlyArray<{ value: FeedScope; label: string }>

const PostList = ({ scope }: { scope: FeedScope }) => {
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery(feedQueries.posts(scope))
  if (!data) {
    return (
      <>
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </>
    )
  }
  const posts = data.pages.flatMap((p) => p.items)
  if (posts.length === 0) {
    return (
      <EmptyState icon={MessageSquareText} title="Nothing here yet">
        Finished weeks show up here by themselves. Be the first: tick off a week, or share a note above.
      </EmptyState>
    )
  }
  return (
    <>
      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {hasNextPage ? (
        <Button variant="outline" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} className="self-center">
          {isFetchingNextPage ? 'Loading…' : 'Show older posts'}
        </Button>
      ) : null}
    </>
  )
}

export const FeedPage = () => {
  const isDesktop = useIsDesktop()
  const { feedNew } = useMe()
  const queryClient = useQueryClient()
  const [scope, setScope] = useState<FeedScope>('class')
  const { mutate: seen } = useMutation({
    mutationFn: markFeedSeen,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQueries.me().queryKey }),
  })
  // Opening the feed clears its "new" count.
  useEffect(() => {
    if (feedNew > 0) seen()
  }, [feedNew, seen])

  const filter = <SegmentedControl label="Whose posts" options={scopes} value={scope} onChange={setScope} itemClassName="whitespace-nowrap px-4" />
  const posts = (
    <>
      <Composer />
      <PostList scope={scope} />
    </>
  )
  if (isDesktop) {
    return (
      <DesktopPage>
        <DesktopHeader
          eyebrow="Your classmates"
          title="Feed"
          actions={
            <>
              {filter}
              <ProfileAvatarLink />
            </>
          }
        />
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-4">{posts}</div>
          <div className="flex flex-col gap-4">
            <ProfileSummaryCard />
            <GroupBoardCard />
          </div>
        </div>
      </DesktopPage>
    )
  }
  return (
    <MobileScreen>
      <PageTitle eyebrow="Your classmates" title="Feed" />
      {filter}
      {posts}
    </MobileScreen>
  )
}
