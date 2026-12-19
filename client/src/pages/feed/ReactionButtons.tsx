import { FileText, Headphones, Sparkles, Star } from 'lucide-react'
import { cn } from '#/lib/cn'
import type { FeedPost } from '#/types/study'

type ReactionButtonsProps = {
  post: FeedPost
  reacted: boolean
  onReact: () => void
  variant: 'desktop' | 'mobile'
}

const mobileIcon = { win: Sparkles, voice: Headphones, note: FileText } as const

export const ReactionButtons = ({ post, reacted, onReact, variant }: ReactionButtonsProps) => {
  const desktop = variant === 'desktop'
  const Icon = desktop ? Star : mobileIcon[post.kind]
  const [label, count] = post.react
  return (
    <div className="flex gap-2">
      <button
        type="button"
        aria-pressed={reacted}
        onClick={onReact}
        className={cn(
          'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium',
          reacted ? 'bg-hl' : 'bg-surface-2',
        )}
      >
        {(!desktop || post.kind === 'win') && <Icon size={desktop ? 12 : 14} fill={desktop ? 'currentColor' : 'none'} />}
        {label} · {count + (reacted ? 1 : 0)}
      </button>
      <button type="button" className="rounded-full bg-surface-2 px-3 py-1.5 text-[12px] font-medium">
        Reply{desktop ? ` · ${post.replies}` : ''}
      </button>
    </div>
  )
}
