import { Check } from 'lucide-react'
import { reading } from '#/lib/sample-data'
import { Button } from '#/components/ui/Button'

type MarkDoneButtonProps = { marked: boolean; onMarkDone: () => void }

export const MarkDoneButton = ({ marked, onMarkDone }: MarkDoneButtonProps) => (
  <Button variant="lime" shape="rounded" className="h-10 px-4 text-[13px]" onClick={onMarkDone} disabled={marked}>
    <Check size={15} strokeWidth={2.5} />
    {marked ? 'Marked done' : `Mark done · +${reading.xp} XP`}
  </Button>
)
