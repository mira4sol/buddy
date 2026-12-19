import { Flame, Pause, Play } from 'lucide-react'
import { cn } from '#/lib/cn'
import { Waveform } from '#/components/ui/Waveform'
import type { FeedPost } from '#/types/study'

const voiceBars = [8, 14, 20, 12, 24, 16, 10, 18, 8, 14, 22, 12, 6, 16, 10]
const desktopVoiceBars = [...voiceBars, ...[...voiceBars].reverse()]

type PostBodyProps = {
  post: FeedPost
  playing: boolean
  onTogglePlay: () => void
  /** Desktop shows the win in a lime box and the note with a border. */
  variant: 'desktop' | 'mobile'
}

export const PostBody = ({ post, playing, onTogglePlay, variant }: PostBodyProps) => {
  const desktop = variant === 'desktop'
  const textClass = desktop ? 'text-[14px]' : 'text-[15px]'

  if (post.kind === 'win') {
    return desktop ? (
      <div className="flex items-center gap-2.5 rounded-xl bg-hl-soft px-4 py-3 text-[14px] font-medium">
        <Flame size={15} fill="var(--color-ink)" />
        {post.text}
      </div>
    ) : (
      <span className={cn('flex-1', textClass)}>{post.text}</span>
    )
  }

  if (post.kind === 'voice') {
    return (
      <>
        {desktop && <div className={textClass}>{post.text}</div>}
        <div className="flex items-center gap-2.5 rounded-2xl bg-surface-2 p-2.5">
          <button
            type="button"
            aria-label={playing ? 'Pause voice clip' : 'Play voice clip'}
            onClick={onTogglePlay}
            className="flex size-[34px] items-center justify-center rounded-full bg-ink text-hl"
          >
            {playing ? <Pause size={15} fill="var(--color-hl)" /> : <Play size={15} fill="var(--color-hl)" />}
          </button>
          <Waveform bars={desktop ? desktopVoiceBars : voiceBars} playing={playing} className="flex-1" />
          <span className="text-[12px] font-semibold text-ink-2">0:{post.secs}</span>
        </div>
        {!desktop && <div className={textClass}>{post.text}</div>}
      </>
    )
  }

  return (
    <>
      <div className={textClass}>{post.text}</div>
      <div
        className={cn(
          'flex flex-col gap-1.5 rounded-2xl bg-paper p-3.5',
          desktop && 'rounded-xl border border-line',
        )}
      >
        {post.lines.map((line) => (
          <div key={line} className={cn('font-medium', desktop ? 'text-[12px] font-semibold' : 'text-[13px]')}>
            {line}
          </div>
        ))}
      </div>
    </>
  )
}
