import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquareText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '#/lib/cn'
import { shortCode } from '#/lib/labels'
import { feedQueries } from '#/hooks/feed/queries'
import { meQueries } from '#/hooks/me/queries'
import { useMe } from '#/hooks/me/useMe'
import { studyQueries } from '#/hooks/study/queries'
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
import type { Course, FeedFilter, FeedScope } from '#/types/api'
import { Composer } from './Composer'
import { PostCard } from './PostCard'
import { FEED_FILTERS } from './postMeta'

const scopes = [
  { value: 'class', label: 'My class' },
  { value: 'group', label: 'My team' },
] as const satisfies ReadonlyArray<{ value: FeedScope; label: string }>

type PostListProps = {
  scope: FeedScope
  filter: FeedFilter
  courseId: string | null
  courses: ReadonlyArray<Course>
  focusedPostId?: string
}

const emptyMessage = (filter: FeedFilter, courseId: string | null) => {
  if (filter === 'wins') return 'Finished weeks show up here by themselves. Tick off a week to post one.'
  if (filter !== 'all' || courseId) return 'No posts match this filter yet. Try switching back to All or share the first note above.'
  return 'Be the first: share a note or ask a question above. Finished weeks are under Wins.'
}

const PostList = ({ scope, filter, courseId, courses, focusedPostId }: PostListProps) => {
  const { data, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery(
    feedQueries.posts(scope, filter, courseId),
  )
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
        {emptyMessage(filter, courseId)}
      </EmptyState>
    )
  }
  return (
    <>
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          courses={courses}
          initialOpen={post.id === focusedPostId}
          highlighted={post.id === focusedPostId}
        />
      ))}
      {hasNextPage ? (
        <Button variant="outline" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} className="self-center">
          {isFetchingNextPage ? 'Loading…' : 'Show older posts'}
        </Button>
      ) : null}
    </>
  )
}

type FeedPageProps = {
  filter: FeedFilter
  onFilterChange: (filter: FeedFilter) => void
  focusedPostId?: string
}

export const FeedPage = ({ filter, onFilterChange, focusedPostId }: FeedPageProps) => {
  const isDesktop = useIsDesktop()
  const { feedNew } = useMe()
  const queryClient = useQueryClient()
  const [scope, setScope] = useState<FeedScope>('class')
  const [courseId, setCourseId] = useState<string | null>(null)
  const { data: courses = [] } = useQuery(studyQueries.courses())

  const { mutate: seen } = useMutation({
    mutationFn: markFeedSeen,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meQueries.me().queryKey }),
  })
  // Opening the feed clears its "new" count.
  useEffect(() => {
    if (feedNew > 0) seen()
  }, [feedNew, seen])

  const scopeSwitch = (
    <SegmentedControl label="Whose posts" options={scopes} value={scope} onChange={setScope} itemClassName="whitespace-nowrap px-4" />
  )

  const filterBar = (
    <div className="flex flex-wrap items-center gap-1.5">
      {FEED_FILTERS.map((f) => (
        <button
          key={f.value}
          type="button"
          aria-pressed={filter === f.value}
          onClick={() => onFilterChange(f.value)}
          className={cn(
            'rounded-full px-3 py-1.5 text-[12px] font-semibold transition',
            filter === f.value ? 'bg-ink text-hl' : 'bg-surface text-ink-2 shadow-card hover:text-ink',
          )}
        >
          {f.label}
        </button>
      ))}
      {courses.length > 0 ? (
        <select
          aria-label="Filter by course"
          value={courseId ?? ''}
          onChange={(e) => setCourseId(e.target.value || null)}
          className="ml-auto h-8 max-w-[175px] rounded-full border border-line bg-surface px-3 text-[12px] font-medium text-ink shadow-card outline-none focus:border-ink"
        >
          <option value="">All courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {shortCode(c.code)} · {c.title}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  )

  const posts = (
    <>
      <Composer courses={courses} defaultCourseId={courseId} />
      {filterBar}
      <PostList scope={scope} filter={filter} courseId={courseId} courses={courses} focusedPostId={focusedPostId} />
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
              {scopeSwitch}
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
      {scopeSwitch}
      {posts}
    </MobileScreen>
  )
}
