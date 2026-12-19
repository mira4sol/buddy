import type React from 'react'

type ProgressRingProps = {
  /** 0..1 */
  pct: number
  size?: number
  stroke?: number
  color?: string
  track?: string
  children?: React.ReactNode
}

export const ProgressRing = ({
  pct,
  size = 34,
  stroke = 4.5,
  color = 'var(--color-ink)',
  track = 'var(--color-surface-2)',
  children,
}: ProgressRingProps) => {
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
          className="transition-all duration-700"
        />
      </svg>
      {children ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {children}
        </div>
      ) : null}
    </div>
  )
}
