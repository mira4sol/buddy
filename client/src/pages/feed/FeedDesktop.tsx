import { Mic } from 'lucide-react'
import { feedFilters, feedPosts, person, reading } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { DesktopHeader } from '#/components/layout/DesktopHeader'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { ProfileAvatarLink } from '#/components/layout/ProfileAvatarLink'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { Card } from '#/components/ui/Card'
import { Pill } from '#/components/ui/Pill'
import { Tag } from '#/components/ui/Tag'
import { ProfileSummaryCard } from '#/pages/me/ProfileSummaryCard'
import { PostBody } from './PostBody'
import { ReactionButtons } from './ReactionButtons'
import { ReadingTogetherCard } from './ReadingTogetherCard'
import { useFeed } from './useFeed'
import type { FeedPost } from '#/types/study'

const kindTag: Record<FeedPost['kind'], string | null> = { win: null, voice: 'Voice clip', note: 'Note' }

const Composer = () => (
  <Card className="flex items-center gap-3 p-4">
    <Avatar src={person('you').avatar} size={36} />
    <label className="flex-1">
      <span className="sr-only">New post</span>
      <input
        placeholder="Share a win, a note or a voice clip"
        className="w-full bg-transparent text-[13px] outline-none placeholder:text-ink-2"
      />
    </label>
    <Button variant="soft" size="sm" className="gap-1 px-3 text-[12px]">
      <Mic size={13} /> Voice
    </Button>
    <Button size="sm" className="px-4 text-[12px]">
      Post
    </Button>
  </Card>
)

export const FeedDesktop = () => {
  const { reacted, toggleReaction, marked, playing, togglePlay } = useFeed()
  return (
    <DesktopPage>
      <DesktopHeader
        eyebrow="Your coursemates"
        title="Feed"
        actions={
          <>
            <div className="flex gap-2">
              {feedFilters.map((filter, i) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={i === 0}
                  className={cn(
                    'h-[34px] rounded-full px-3.5 text-[12px] font-semibold',
                    i === 0 ? 'bg-ink text-white' : 'border border-line bg-surface',
                  )}
                >
                  {filter}
                </button>
              ))}
            </div>
            <ProfileAvatarLink />
          </>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex flex-col gap-4">
          <Composer />
          {marked && (
            <Card className="flex flex-col gap-3 p-5 ring-2 ring-hl">
              <div className="flex items-center gap-3">
                <Avatar src={person('you').avatar} size={36} />
                <div className="flex-1">
                  <div className="text-[14px] font-semibold">You</div>
                  <div className="text-[11px] text-ink-2">Descriptive Statistics · just now</div>
                </div>
                <Pill className="px-2 py-0.5 text-[11px]">+{reading.xp} XP</Pill>
              </div>
              <div className="rounded-xl bg-hl-soft px-4 py-3 text-[14px] font-medium">
                Marked “{reading.markedTitle}” as done
              </div>
            </Card>
          )}
          {feedPosts.map((post) => {
            const tag = kindTag[post.kind]
            return (
              <Card key={post.id} className="flex flex-col gap-3 p-5">
                <div className="flex items-center gap-3">
                  <Avatar src={person(post.who).avatar} size={36} />
                  <div className="flex-1">
                    <div className="text-[14px] font-semibold">{person(post.who).name}</div>
                    <div className="text-[11px] text-ink-2">{post.meta}</div>
                  </div>
                  {post.kind === 'win' ? <Pill className="px-2 py-0.5 text-[11px]">+{post.xp} XP</Pill> : null}
                  {tag ? <Tag tone="soft">{tag}</Tag> : null}
                </div>
                <PostBody
                  post={post}
                  variant="desktop"
                  playing={playing === post.id}
                  onTogglePlay={() => togglePlay(post.id)}
                />
                <ReactionButtons
                  post={post}
                  variant="desktop"
                  reacted={reacted[post.id] === true}
                  onReact={() => toggleReaction(post.id)}
                />
              </Card>
            )
          })}
        </div>
        <div className="flex flex-col gap-4">
          <ProfileSummaryCard />
          <ReadingTogetherCard />
        </div>
      </div>
    </DesktopPage>
  )
}
