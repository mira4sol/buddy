import { LoaderCircle } from 'lucide-react'
import { cn } from '#/lib/cn'

export const Spinner = ({ size = 18, className }: { size?: number; className?: string }) => (
  <LoaderCircle size={size} aria-hidden className={cn('animate-spin', className)} />
)
