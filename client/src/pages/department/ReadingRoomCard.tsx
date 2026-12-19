import { Link } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { img, yourDepartment } from '#/lib/sample-data'
import { cn } from '#/lib/cn'

type ReadingRoomCardProps = { className?: string }

/** The department's reading room photo with the "Sit down" call to action. */
export const ReadingRoomCard = ({ className }: ReadingRoomCardProps) => (
  <div className={cn('relative h-[230px] overflow-hidden rounded-[24px]', className)}>
    <img src={img('room.jpg')} alt="" className="absolute inset-0 size-full object-cover" />
    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink/85" />
    <div className="absolute bottom-4 left-4 text-white">
      <div className="text-[17px] font-semibold">{yourDepartment.room}</div>
      <div className="text-[12px] text-white/75">
        {yourDepartment.reading} reading · {yourDepartment.tablesFree} tables free
      </div>
    </div>
    <Link
      to="/library"
      className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-hl py-2.5 pl-4 pr-3.5 text-[15px] font-semibold transition active:scale-95"
    >
      Sit down <ArrowRight size={16} />
    </Link>
  </div>
)
