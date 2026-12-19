import { Link } from '@tanstack/react-router'
import { cn } from '#/lib/cn'
import { LiveDot } from '#/components/ui/LiveDot'
import type { MapSpot } from './campusMapSpots'

type MapLabelProps = { spot: MapSpot; className?: string }

export const MapLabel = ({ spot, className }: MapLabelProps) => (
  <Link
    to={spot.to}
    className={cn(
      'absolute flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white/90 py-1 pl-2 pr-2.5 text-[12px] shadow backdrop-blur',
      className,
    )}
    style={{ left: spot.left, top: spot.top }}
  >
    <LiveDot tone={spot.tone} />
    <b>{spot.name}</b>
    <span className="text-ink-2">{spot.sub}</span>
  </Link>
)
