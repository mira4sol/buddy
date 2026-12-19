import { Link } from '@tanstack/react-router'
import { BookOpen, Check, ChevronLeft, Clock, ExternalLink, Mic } from 'lucide-react'
import { avatars, firstName, img, person, reading, readingTable, team, yourDepartment } from '#/lib/sample-data'
import { formatClipLength, formatClock } from '#/lib/date'
import { cn } from '#/lib/cn'
import { Avatar } from '#/components/ui/Avatar'
import { AvatarStack } from '#/components/ui/AvatarStack'
import { Waveform } from '#/components/ui/Waveform'
import { MicControls } from './MicControls'
import { useReadingRoom } from './useReadingRoom'

// Status bar height on a real phone, added to every top offset below.
const SAFE = 'env(safe-area-inset-top)'

const tagClass = 'absolute whitespace-nowrap rounded-full bg-night/75 py-1 text-[12px] text-white backdrop-blur'

export const LibraryMobile = () => {
  const { focusSecs, marked, voice, talk, handleMarkDone } = useReadingRoom()
  const latest = voice.at(0)
  return (
    <div className="relative min-h-dvh animate-screen-in bg-night">
      <div className="relative" style={{ height: `calc(${SAFE} + 406px)` }}>
        <img src={img('room.jpg')} alt="" className="size-full object-cover object-[18%_center]" />
        <div className="absolute inset-x-0 top-0 h-[150px] bg-gradient-to-b from-black/55 to-transparent" />
        <span className={cn(tagClass, 'px-2.5 ring-[1.5px] ring-hl')} style={{ left: 20, top: `calc(${SAFE} + 142px)` }}>
          <b>You</b> <span className="text-white/70">sitting down</span>
        </span>
        <span
          className={cn(tagClass, 'flex items-center gap-1.5 pl-1 pr-2.5 ring-[1.5px] ring-hl')}
          style={{ left: 150, top: `calc(${SAFE} + 162px)` }}
        >
          <span className="flex size-5 items-center justify-center rounded-full bg-hl text-ink">
            <Mic size={12} strokeWidth={2.5} />
          </span>
          <b>Amara</b> <span className="text-white/70">Statistics</span>
        </span>
        <span className={cn(tagClass, 'px-2.5')} style={{ right: 18, top: `calc(${SAFE} + 106px)` }}>
          <b>Chidi</b> <span className="text-white/70">Physics</span>
        </span>
      </div>

      <div
        className="absolute inset-x-5 z-20 flex items-center justify-between"
        style={{ top: `calc(${SAFE} + 24px)` }}
      >
        <Link
          to="/school/ai"
          aria-label="Leave table"
          className="flex size-[38px] items-center justify-center rounded-full bg-night/50 text-white backdrop-blur"
        >
          <ChevronLeft size={20} strokeWidth={2.2} />
        </Link>
        <div className="text-center text-white">
          <h1 className="text-[17px] font-semibold">{yourDepartment.room}</h1>
          <div className="flex items-center justify-center gap-1.5 text-[12px] text-white/80">
            <span className="size-[7px] rounded-full bg-hl" />
            {yourDepartment.reading} reading now
          </div>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-night/50 px-3 py-2 text-[12px] font-semibold text-white backdrop-blur">
          <Clock size={14} />
          {formatClock(focusSecs)}
        </span>
      </div>

      <section
        aria-label={readingTable.name}
        className="relative -mt-[52px] flex flex-col gap-3 rounded-t-[28px] border-t border-white/10 bg-night-2 px-5 pb-[calc(env(safe-area-inset-bottom)+96px)] pt-2.5"
        style={{ minHeight: `calc(100dvh - ${SAFE} - 354px)` }}
      >
        <span className="mx-auto h-[5px] w-9 rounded-full bg-white/20" />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[22px] font-semibold text-white">{readingTable.name}</h2>
            <div className="text-[13px] text-white/60">
              {readingTable.course} · {readingTable.seated} at this table
            </div>
          </div>
          <AvatarStack srcs={avatars([...team.readers, 'you'])} size={28} ring="var(--color-night-2)" />
        </div>

        <div className="flex items-center gap-3 rounded-[18px] bg-white/[.06] p-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-white">
            <BookOpen size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-[.06em] text-white/50">You are reading</div>
            <div className="truncate text-[15px] font-medium text-white">{reading.shortTitle}</div>
          </div>
          <button
            type="button"
            onClick={handleMarkDone}
            disabled={marked}
            className={cn(
              'flex items-center gap-1 rounded-full px-3 py-2 text-[12px] font-semibold',
              marked ? 'bg-hl text-ink' : 'bg-white/[.12] text-white',
            )}
          >
            {marked ? (
              <>
                <Check size={14} /> Done
              </>
            ) : (
              <>
                Mark done <ExternalLink size={13} />
              </>
            )}
          </button>
        </div>

        {latest ? (
          <div className="flex items-center gap-2.5">
            <Avatar src={person(latest.who).avatar} size={32} ring="var(--color-hl)" />
            <div className="min-w-0 flex-1">
              <div className="text-[12px] text-white/55">
                {firstName(latest.who)} · {formatClipLength(latest.secs)} · {latest.when}
              </div>
              <div className="truncate text-[13px] text-white">“{latest.text}”</div>
            </div>
            <Waveform bars={[6, 12, 18, 10, 22, 14, 8, 16, 6]} playing={talk.talking} delayMs={80} barClassName="bg-hl" />
          </div>
        ) : null}

        <MicControls talk={talk} className="mt-auto" />
      </section>
    </div>
  )
}
