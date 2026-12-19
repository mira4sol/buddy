import { Star } from 'lucide-react'

type StarsProps = {
  /** Filled stars out of 5. */
  n: number
  size?: number
  on?: string
  off?: string
}

export const Stars = ({
  n,
  size = 16,
  on = 'var(--color-ink)',
  off = 'var(--color-star-off)',
}: StarsProps) => (
  <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${n} of 5 stars`}>
    {[0, 1, 2, 3, 4].map((i) => (
      <Star key={i} size={size} fill={i < n ? on : off} stroke="none" />
    ))}
  </span>
)
