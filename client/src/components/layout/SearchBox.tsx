import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { shortCode } from '#/lib/labels'
import { meQueries } from '#/hooks/me/queries'
import { useDebounced } from '#/hooks/useDebounced'
import { Avatar } from '#/components/ui/Avatar'
import { Eyebrow } from '#/components/ui/Eyebrow'
import { Spinner } from '#/components/ui/Spinner'
import type React from 'react'

const rowClass = 'flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] hover:bg-paper focus-visible:bg-paper'

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="py-1.5">
    <Eyebrow className="px-2.5 pb-1 text-[10px]">{title}</Eyebrow>
    {children}
  </div>
)

/** Finds the class's courses, people and notes as you type. */
export const SearchBox = () => {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const query = useDebounced(text.trim())
  const { data, isFetching } = useQuery({ ...meQueries.search(query), placeholderData: keepPreviousData })
  const close = () => {
    setOpen(false)
    setText('')
  }
  const found = data ? data.courses.length + data.people.length + data.notes.length : 0

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <label className="flex h-10 w-[300px] items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-ink-2 focus-within:border-ink">
        <Search size={16} aria-hidden />
        <span className="sr-only">Search</span>
        <input
          type="search"
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value)
            setOpen(true)
          }}
          placeholder="Search courses, people, notes"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-2"
        />
        {isFetching ? <Spinner size={14} /> : null}
      </label>
      {open && query.length >= 2 && data ? (
        <div className="absolute inset-x-0 top-12 z-40 max-h-[420px] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-toast">
          {found === 0 ? <p className="p-4 text-center text-[13px] text-ink-2">Nothing matches “{query}”.</p> : null}
          {data.courses.length > 0 ? (
            <Section title="Courses">
              {data.courses.map((c) => (
                <Link key={c.id} to="/courses/$courseId" params={{ courseId: c.id }} onClick={close} className={rowClass}>
                  <span className="shrink-0 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold text-hl">{shortCode(c.code)}</span>
                  <span className="truncate font-semibold">{c.title}</span>
                </Link>
              ))}
            </Section>
          ) : null}
          {data.people.length > 0 ? (
            <Section title="People">
              {data.people.map((p) => (
                <Link key={p.id} to="/ranks" onClick={close} className={rowClass}>
                  <Avatar name={p.name} src={p.avatar} size={26} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                  <span className="text-[11px] text-ink-2">{p.groupName}</span>
                </Link>
              ))}
            </Section>
          ) : null}
          {data.notes.length > 0 ? (
            <Section title="Notes">
              {data.notes.map((n) => (
                <Link key={n.id} to="/feed" onClick={close} className={rowClass}>
                  <span className="min-w-0">
                    <span className="block truncate">{n.body}</span>
                    <span className="block text-[11px] text-ink-2">{n.author}</span>
                  </span>
                </Link>
              ))}
            </Section>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
