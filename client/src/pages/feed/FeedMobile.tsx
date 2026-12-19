import { Plus } from 'lucide-react'
import { feedFilters, feedPosts, firstName, person, reading } from '#/lib/sample-data'
import { cn } from '#/lib/cn'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { IconButton } from '#/components/ui/IconButton'
import { PageTitle } from '#/components/ui/PageTitle'
import { Pill } from '#/components/ui/Pill'
import { PostBody } from './PostBody'
import { ReactionButtons } from './ReactionButtons'
import { useFeed } from './useFeed'

export const FeedMobile = () => {
  const { reacted, toggleReaction, marked, playing, togglePlay } = useFeed()
  return (
    <MobileScreen>
      <div className="flex items-end justify-between">
        <PageTitle eyebrow="Your coursemates" title="Feed" />
        <IconButton label="New post" size={40} className="mb-1 bg-ink text-hl">
          <Plus size={20} strokeWidth={2.4} />
        </IconButton>
      </div>
      <div className="flex gap-2">
        {feedFilters.map((filter, i) => (
          <button
            key={filter}
            type="button"
            aria-pressed={i === 0}
            className={cn(
              'rounded-full px-3.5 py-2 text-[13px] font-semibold',
              i === 0 ? 'bg-ink text-white' : 'border border-line bg-surface',
            )}
          >
            {filter}
          </button>
        ))}
      </div>

      {marked && (
        <Card className="flex flex-col gap-3 p-4 ring-2 ring-hl">
          <div className="flex items-center gap-2.5">
            <Avatar src={person('you').avatar} size={36} />
            <div>
              <div className="text-[15px] font-semibold">You</div>
              <div className="text-[12px] text-ink-2">Descriptive Statistics · just now</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex-1 text-[15px]">Marked “{reading.markedTitle}” as done</span>
            <Pill>+{reading.xp} XP</Pill>
          </div>
        </Card>
      )}

      {feedPosts.map((post) => (
        <Card key={post.id} className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2.5">
            <Avatar src={person(post.who).avatar} size={36} />
            <div>
              <div className="text-[15px] font-semibold">{firstName(post.who)}</div>
              <div className="text-[12px] text-ink-2">{post.meta}</div>
            </div>
          </div>
          {post.kind === 'win' ? (
            <div className="flex items-center gap-2">
              <PostBody post={post} variant="mobile" playing={false} onTogglePlay={() => undefined} />
              <Pill>+{post.xp} XP</Pill>
            </div>
          ) : (
            <PostBody
              post={post}
              variant="mobile"
              playing={playing === post.id}
              onTogglePlay={() => togglePlay(post.id)}
            />
          )}
          <ReactionButtons
            post={post}
            variant="mobile"
            reacted={reacted[post.id] === true}
            onReact={() => toggleReaction(post.id)}
          />
        </Card>
      ))}
    </MobileScreen>
  )
}
