import { cn } from '#/lib/cn'

type WaveformProps = {
  bars: Array<number>
  playing: boolean
  barClassName?: string
  delayMs?: number
  className?: string
}

/** Animated voice-clip bars; heights are in px. */
export const Waveform = ({
  bars,
  playing,
  barClassName = 'bg-ink',
  delayMs = 70,
  className,
}: WaveformProps) => (
  <span aria-hidden className={cn('flex h-6 items-center gap-[2.5px]', className)}>
    {bars.map((height, i) => (
      <span
        // A fixed decorative pattern that never reorders, so the index is stable.
        key={i}
        className={cn('wave-bar w-[3px] rounded', barClassName)}
        style={{
          height,
          animationDelay: `${i * delayMs}ms`,
          animationPlayState: playing ? 'running' : 'paused',
        }}
      />
    ))}
  </span>
)
