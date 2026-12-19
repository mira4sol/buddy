import { Mic, Users, Volume1 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { readingTable } from '#/lib/sample-data'
import { formatClipLength } from '#/lib/date'
import { cn } from '#/lib/cn'
import type { useHoldToTalk } from '#/hooks/useHoldToTalk'

type MicControlsProps = {
  talk: ReturnType<typeof useHoldToTalk>
  className?: string
}

const SideButton = ({ icon: Icon, label }: { icon: LucideIcon; label: string }) => (
  <div className="flex flex-col items-center gap-1.5">
    <span className="flex size-[52px] items-center justify-center rounded-full bg-white/[.08] text-white">
      <Icon size={22} aria-hidden />
    </span>
    <span className="text-[12px] text-white/70">{label}</span>
  </div>
)

/** Table button, the lime hold-to-talk mic and Whisper. */
export const MicControls = ({ talk, className }: MicControlsProps) => (
  <div className={cn('flex items-center justify-between px-2', className)}>
    <SideButton icon={Users} label={readingTable.name} />
    <div className="flex flex-col items-center gap-2">
      <span className="relative flex size-24 select-none items-center justify-center">
        {talk.talking && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-hl/40" />}
        <span className="absolute inset-0 rounded-full bg-hl/15" />
        <button
          type="button"
          aria-label={`Hold to talk to ${readingTable.name}`}
          aria-pressed={talk.talking}
          className={cn(
            'relative flex size-[78px] touch-none items-center justify-center rounded-full bg-hl text-ink shadow-mic transition',
            talk.talking && 'scale-110',
          )}
          {...talk.buttonProps}
        >
          <Mic size={32} strokeWidth={2} />
        </button>
      </span>
      <span className="text-[12px] font-semibold text-white" aria-live="polite">
        {talk.talking ? `Talking to ${readingTable.name} · ${formatClipLength(talk.elapsed)}` : 'Hold to talk'}
      </span>
    </div>
    <SideButton icon={Volume1} label="Whisper" />
  </div>
)
