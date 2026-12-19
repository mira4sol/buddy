import { Link } from '@tanstack/react-router'
import { BookOpen, ChevronLeft, Clock, ExternalLink, Mic, Play, Plus } from 'lucide-react'
import { Fragment } from 'react'
import type React from 'react'
import {
  firstName,
  img,
  person,
  reading,
  readingTable,
  tableMembers,
  yourDepartment,
  yourSchool,
} from '#/lib/sample-data'
import { formatClipLength, formatClock, formatNumber } from '#/lib/date'
import { cn } from '#/lib/cn'
import { Avatar } from '#/components/ui/Avatar'
import { Button, buttonClass } from '#/components/ui/Button'
import { Coin } from '#/components/ui/Coin'
import { LiveDot } from '#/components/ui/LiveDot'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { Waveform } from '#/components/ui/Waveform'
import { MarkDoneButton } from './MarkDoneButton'
import { MicControls } from './MicControls'
import { roomTags } from './roomTags'
import { useReadingRoom } from './useReadingRoom'

const crumbs = [
  { label: 'Campus', to: '/campus' as const },
  { label: yourSchool.name, to: '/school' as const },
  { label: yourDepartment.room },
]

const StatusChip = ({ children }: { children: React.ReactNode }) => (
  <span className="flex h-[42px] items-center gap-2 rounded-xl border border-white/10 bg-night-2 px-3.5 text-[12px] font-semibold text-white">
    {children}
  </span>
)

export const LibraryDesktop = () => {
  const { focusSecs, marked, voice, coins, talk, handleMarkDone } = useReadingRoom()
  return (
    <div className="flex h-dvh min-h-[720px] animate-screen-in flex-col bg-night px-6 pb-6 pt-6 text-white">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Link
            to="/school/ai"
            className="flex h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-white/[.04] pl-3 pr-4 text-[13px] font-semibold"
          >
            <ChevronLeft size={16} strokeWidth={2.2} />
            Leave table
          </Link>
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-white/60">
            {crumbs.map((crumb, i) => (
              <Fragment key={crumb.label}>
                {i > 0 && <span>/</span>}
                {crumb.to ? (
                  <Link to={crumb.to} className="hover:text-white">
                    {crumb.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="font-semibold text-white">
                    {crumb.label}
                  </span>
                )}
              </Fragment>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <StatusChip>
            <LiveDot tone="plain" />
            {yourDepartment.reading} reading in this room
          </StatusChip>
          <StatusChip>
            <Clock size={15} />
            {formatClock(focusSecs)} <span className="font-medium text-white/70">focused</span>
          </StatusChip>
          <StatusChip>
            <Coin className="ring-0" />
            {formatNumber(coins)}
            <span className="sr-only">coins</span>
          </StatusChip>
        </div>
      </header>

      <div className="mt-5 flex min-h-0 flex-1 gap-5">
        <section aria-label={yourDepartment.room} className="relative min-w-0 flex-1 overflow-hidden rounded-[24px]">
          <img src={img('room.jpg')} alt="" className="absolute inset-0 size-full object-cover" />
          {roomTags.map((tag) => (
            <span
              key={tag.who}
              className={cn(
                'absolute flex items-center gap-1.5 whitespace-nowrap rounded-full bg-night/75 py-1.5 text-[12px] text-white backdrop-blur',
                tag.talking ? 'pl-1.5 pr-3' : 'px-3',
                (tag.talking || tag.you) && 'ring-[1.5px] ring-hl',
              )}
              style={{ left: tag.left, top: tag.top }}
            >
              {tag.talking ? (
                <span className="flex size-5 items-center justify-center rounded-full bg-hl text-ink">
                  <Mic size={12} strokeWidth={2.5} />
                </span>
              ) : null}
              <b>{tag.label}</b>
              <span className="text-white/70">{tag.detail}</span>
            </span>
          ))}

          <div className="absolute inset-x-5 bottom-5 flex items-center gap-4 rounded-[20px] border border-white/10 bg-night/80 px-5 py-4 backdrop-blur">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10">
              <BookOpen size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-[.06em] text-white/50">You are reading</div>
              <div className="text-[15px] font-semibold leading-5">{reading.title}</div>
            </div>
            <div className="w-[150px]">
              <div className="text-[11px] text-white/60">
                Page {reading.page} of {reading.pages}
              </div>
              <ProgressBar
                pct={reading.page / reading.pages}
                height={5}
                trackClassName="bg-white/15"
                fillClassName="bg-hl"
                className="mt-1.5"
                label="Reading progress"
              />
            </div>
            <a
              href="#lms"
              className={buttonClass({ variant: 'night', shape: 'rounded', className: 'h-10 bg-transparent px-4 text-[13px] border-white/20' })}
            >
              Open on LMS <ExternalLink size={14} />
            </a>
            <MarkDoneButton marked={marked} onMarkDone={handleMarkDone} />
          </div>
        </section>

        <aside className="flex w-[340px] shrink-0 flex-col rounded-[24px] border border-white/10 bg-night-2 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-semibold leading-7">{readingTable.name}</h1>
              <div className="text-[13px] leading-[18px] text-white/60">
                {readingTable.course} · {readingTable.seated} of {readingTable.seats} seats
              </div>
            </div>
            <Button variant="glass" shape="rounded" className="h-9 bg-white/10 px-3.5 text-[13px]">
              <Plus size={15} /> Invite
            </Button>
          </div>

          <ul className="mt-4 flex flex-col">
            {tableMembers.map((member) => (
              <li key={member.who} className="flex items-center gap-3 py-2.5">
                <Avatar src={person(member.who).avatar} size={32} ring={member.talking ? 'var(--color-hl)' : undefined} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold leading-4">{person(member.who).name}</span>
                  <span className="block text-[11px] leading-4 text-white/55">{member.sub}</span>
                </span>
                {member.talking ? (
                  <Waveform bars={[6, 12, 9, 15, 8]} playing barClassName="bg-hl" className="h-4 gap-[2px]" />
                ) : (
                  <span className="text-[11px] text-white/55">{member.status}</span>
                )}
              </li>
            ))}
          </ul>

          <div className="mt-3 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[.06em] text-white/50">Walkie-talkie</span>
              <span className="text-[11px] text-white/50">{readingTable.name} only</span>
            </div>
            <ul className="mt-3 flex flex-col gap-2">
              {voice.slice(0, 3).map((note) => (
                <li key={note.id} className="flex items-center gap-2.5 rounded-xl bg-white/[.06] p-2.5">
                  <button
                    type="button"
                    aria-label={`Play voice note from ${firstName(note.who)}`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-hl text-ink"
                  >
                    <Play size={13} fill="currentColor" />
                  </button>
                  <span className="min-w-0">
                    <span className="block text-[11px] text-white/55">
                      {firstName(note.who)} · {formatClipLength(note.secs)} · {note.when}
                    </span>
                    <span className="block truncate text-[12px] font-semibold">“{note.text}”</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-auto pt-4">
            <MicControls talk={talk} />
            <p className="mx-auto mt-3 max-w-[260px] text-center text-[11px] leading-4 text-white/60">
              Hold the mic, or press and hold Space on it, to talk to {readingTable.name}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
