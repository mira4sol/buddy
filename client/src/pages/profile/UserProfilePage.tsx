import { useSuspenseQuery } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { ArrowLeft, BookOpen, Check, Flame, Link2, Mail, Trophy } from 'lucide-react'
import { useState } from 'react'
import { cn } from '#/lib/cn'
import { formatNumber, formatShortDay, percent } from '#/lib/date'
import { plural, roleLabel, shortCode, termName } from '#/lib/labels'
import { meQueries } from '#/hooks/me/queries'
import { useIsDesktop } from '#/hooks/useIsDesktop'
import { DesktopPage } from '#/components/layout/DesktopPage'
import { MobileScreen } from '#/components/layout/MobileScreen'
import { Avatar } from '#/components/ui/Avatar'
import { Card } from '#/components/ui/Card'
import { Coin } from '#/components/ui/Coin'
import { EmptyState } from '#/components/ui/EmptyState'
import { Pill } from '#/components/ui/Pill'
import { ProgressBar } from '#/components/ui/ProgressBar'
import { ProgressRing } from '#/components/ui/ProgressRing'
import { Stars } from '#/components/ui/Stars'
import { Tag } from '#/components/ui/Tag'
import { badgeImage } from '#/pages/me/MeSections'
import type { ProfileCourseProgress, ProfileCourseWeek, UserProfile } from '#/types/api'

const WhatsAppGlyph = () => (
  <svg viewBox="0 0 24 24" className="size-3.5 fill-current" aria-hidden>
    <path d="M12.031 2C6.508 2 2.016 6.492 2.016 12.015c0 1.766.462 3.49 1.34 5.012L2 22l5.107-1.339a9.98 9.98 0 0 0 4.924 1.298h.004c5.522 0 10.015-4.492 10.015-10.016A9.953 9.953 0 0 0 19.12 4.93 9.946 9.946 0 0 0 12.031 2Zm5.847 14.234c-.248.698-1.445 1.334-1.999 1.416-.513.076-1.163.108-1.878-.118-.434-.138-.99-.322-1.703-.63-2.997-1.294-4.954-4.316-5.104-4.516-.149-.2-1.219-1.622-1.219-3.094 0-1.472.771-2.196 1.045-2.495.274-.3.597-.374.796-.374.199 0 .398.002.573.01.184.01.43-.07.673.514.249.599.846 2.071.92 2.221.075.15.125.324.025.524-.1.199-.15.324-.299.499-.15.174-.315.39-.449.524-.15.149-.306.311-.131.611.174.3.775 1.279 1.664 2.071 1.143 1.019 2.106 1.335 2.405 1.485.299.15.473.125.647-.075.174-.199.747-.872.946-1.172.199-.299.398-.249.672-.15.274.1 1.743.822 2.042.972.299.15.498.224.573.349.074.125.074.723-.174 1.421Z" />
  </svg>
)

const TopBar = () => {
  const router = useRouter()
  const [copied, setCopied] = useState(false)

  const goBack = () => {
    if (window.history.length > 1) router.history.back()
    else void router.navigate({ to: '/' })
  }

  const copyLink = () => {
    void navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    })
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink shadow-card transition hover:bg-surface-2"
      >
        <ArrowLeft size={15} /> Back
      </button>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink shadow-card transition hover:bg-surface-2"
      >
        {copied ? <Check size={14} className="text-ink" /> : <Link2 size={14} />}
        {copied ? 'Link copied' : 'Copy link'}
      </button>
    </div>
  )
}

const ProfileHero = ({ profile }: { profile: UserProfile }) => {
  const { stats } = profile
  const klass = profile.class
  const xpSpan = stats ? Math.max(1, stats.nextLevelXp - stats.levelXp) : 1
  const xpPct = stats ? Math.max(0, Math.min(1, (stats.xp - stats.levelXp) / xpSpan)) : 0

  const subtitle = [
    klass?.department,
    klass?.term ? termName(klass.term) : null,
    klass?.group?.name ?? (klass ? 'No study group' : null),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-ink p-6 text-white shadow-dark-card lg:p-7">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-hl/15 blur-3xl"
      />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={profile.name} src={profile.avatar} size={76} ring="var(--color-hl)" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-[24px] font-bold leading-7 tracking-[-0.5px] lg:text-[28px] lg:leading-8">
                {profile.name}
              </h1>
              {klass && klass.role !== 'student' ? (
                <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-semibold text-hl">
                  {roleLabel[klass.role]}
                </span>
              ) : null}
            </div>
            {subtitle ? <p className="mt-1 text-[13px] leading-5 text-white/75">{subtitle}</p> : null}
            <p className="mt-0.5 text-[12px] text-white/50">Joined {formatShortDay(profile.joinedDay)}</p>
          </div>
        </div>

        {profile.whatsapp || profile.email ? (
          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            {profile.whatsapp ? (
              <a
                href={`https://wa.me/${profile.whatsapp.replace(/^\+/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/20 px-3.5 py-1.5 text-[12px] font-semibold text-[#5ef092] transition hover:bg-[#25D366]/30"
              >
                <WhatsAppGlyph /> Message on WhatsApp
              </a>
            ) : null}
            {profile.email ? (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-white/60">
                <Mail size={12} /> {profile.email}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      {stats ? (
        <div className="relative mt-6 rounded-2xl bg-white/[0.07] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
            <span className="flex items-center gap-2 font-semibold">
              <span className="rounded-full bg-hl px-2.5 py-0.5 text-[11px] font-bold text-ink">
                Level {stats.level}
              </span>
              <span>{formatNumber(stats.xp)} XP</span>
            </span>
            <span className="text-[12px] text-white/60">
              {formatNumber(Math.max(0, stats.nextLevelXp - stats.xp))} XP to Level {stats.level + 1}
            </span>
          </div>
          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div
              style={{ width: `${Math.max(stats.xp > 0 ? 3 : 0, Math.round(xpPct * 100))}%` }}
              className="h-full rounded-full bg-hl transition-[width] duration-500"
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

const KpiStrip = ({ profile }: { profile: UserProfile }) => {
  const { stats } = profile
  if (!stats) return null
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card className="flex flex-col gap-1 p-4">
        <Flame size={19} fill="var(--color-hl)" />
        <span className="mt-1 text-[20px] font-bold leading-6">{plural(stats.streak.current, 'day')}</span>
        <span className="text-[12px] text-ink-2">Streak · best {stats.streak.best}</span>
      </Card>
      <Card className="flex flex-col gap-1 p-4">
        <Trophy size={19} />
        <span className="mt-1 text-[20px] font-bold leading-6">
          {stats.weekRank ? `#${stats.weekRank}` : '—'}
          {stats.weekRank ? <span className="text-[13px] font-normal text-ink-2"> / {stats.classSize}</span> : null}
        </span>
        <span className="text-[12px] text-ink-2">+{formatNumber(stats.weekXp)} XP this week</span>
      </Card>
      <Card className="flex flex-col gap-1 p-4">
        <Stars n={stats.stars.level} />
        <span className="mt-1 text-[20px] font-bold leading-6">{stats.stars.title}</span>
        <span className="text-[12px] text-ink-2">{stats.stars.type}</span>
      </Card>
      <Card className="flex flex-col gap-1 p-4">
        <Coin className="size-5" />
        <span className="mt-1 text-[20px] font-bold leading-6">{formatNumber(stats.coins)}</span>
        <span className="text-[12px] text-ink-2">Coins · 1 per 10 XP</span>
      </Card>
    </div>
  )
}

const weekTileClass = (w: ProfileCourseWeek) => {
  if (w.done) return 'bg-ink text-hl font-semibold'
  if (w.lecturesDone > 0) return 'bg-hl-soft text-ink ring-1 ring-hl font-semibold'
  if (w.behind) return 'bg-behind-soft text-behind font-medium'
  if (w.ready) return 'bg-paper text-ink-2'
  return 'bg-paper/60 text-ink-3/60'
}

const weekTitle = (w: ProfileCourseWeek) => {
  if (!w.ready) return `Week ${w.week}: not set up yet`
  const topic = w.title ? `: ${w.title}` : ''
  const state = w.done ? 'Completed' : w.behind ? 'Behind' : `${w.lecturesDone}/${w.lecturesTotal} lectures`
  return `Week ${w.week}${topic} — ${state}`
}

const CourseProgressCard = ({ course }: { course: ProfileCourseProgress }) => {
  const behind = course.behindBy > 0
  return (
    <Card className="p-4 lg:p-5">
      <div className="flex items-center gap-3.5">
        <ProgressRing pct={course.pct} size={46} stroke={4.5} color={behind ? 'var(--color-behind)' : 'var(--color-ink)'}>
          <span className="text-[11px] font-bold">{percent(course.pct)}</span>
        </ProgressRing>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink-2">
              {shortCode(course.code)}
            </span>
            <span className="text-[11px] text-ink-3">{plural(course.units, 'unit')}</span>
            {course.assessmentsTotal > 0 ? (
              <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] font-medium text-ink-2">
                {course.assessmentsDone}/{course.assessmentsTotal} assessments
              </span>
            ) : null}
          </div>
          <h3 className="mt-1 truncate text-[15px] font-semibold leading-5">{course.title}</h3>
          <p className={cn('mt-0.5 text-[12px]', behind ? 'text-behind' : 'text-ink-2')}>
            {course.weeksDone} of {course.weeksTotal} weeks · {course.lecturesDone}/{course.lecturesTotal} lectures
            {behind ? ` · ${course.behindBy} behind` : ''}
          </p>
        </div>
        {course.pct === 1 && course.lecturesTotal > 0 ? (
          <Pill className="shrink-0">
            <Check size={12} strokeWidth={3} /> Done
          </Pill>
        ) : behind ? (
          <Tag className="shrink-0 bg-behind-soft text-behind">{course.behindBy} behind</Tag>
        ) : null}
      </div>

      <div className="mt-3.5 grid grid-cols-6 gap-1.5 sm:grid-cols-12">
        {course.weeks.map((w) => (
          <div
            key={w.week}
            title={weekTitle(w)}
            aria-label={weekTitle(w)}
            className={cn(
              'flex h-7 items-center justify-center rounded-lg text-[11px] transition',
              weekTileClass(w),
            )}
          >
            W{w.week}
          </div>
        ))}
      </div>
    </Card>
  )
}

const CoursesProgressSection = ({ profile }: { profile: UserProfile }) => {
  const { courses, readWeek } = profile
  const term = profile.class?.term ?? null
  const weeksDone = courses.reduce((s, c) => s + c.weeksDone, 0)
  const weeksTotal = courses.reduce((s, c) => s + c.weeksTotal, 0)
  const lecturesDone = courses.reduce((s, c) => s + c.lecturesDone, 0)
  const lecturesTotal = courses.reduce((s, c) => s + c.lecturesTotal, 0)
  const behind = courses.reduce((s, c) => s + c.behindBy, 0)
  const pct = weeksTotal > 0 ? weeksDone / weeksTotal : 0

  return (
    <div className="flex flex-col gap-3.5">
      <Card className="flex flex-col gap-4 rounded-[26px] p-5 sm:flex-row sm:items-center">
        <ProgressRing pct={pct} size={96} stroke={10}>
          <span className="text-[22px] font-bold">{percent(pct)}</span>
          <span className="text-[11px] text-ink-2">done</span>
        </ProgressRing>
        <div className="flex flex-1 flex-col items-start gap-1.5">
          {term ? (
            <span className="text-[11px] font-semibold uppercase tracking-[.06em] text-ink-3">
              {termName(term)} · {term.session}
            </span>
          ) : null}
          <h2 className="text-[18px] font-bold leading-6">
            {weeksDone} of {weeksTotal} course weeks finished
          </h2>
          <p className="text-[13px] text-ink-2">
            {lecturesDone} of {lecturesTotal} lectures across {plural(courses.length, 'course')} · read up to week {readWeek}
          </p>
          {behind > 0 ? (
            <Tag className="bg-behind-soft text-behind">{plural(behind, 'week')} behind</Tag>
          ) : (
            <Pill>
              <Check size={12} strokeWidth={3} /> On track
            </Pill>
          )}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 className="text-[17px] font-semibold">Courses ({courses.length})</h2>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-ink" /> Done
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-hl-soft ring-1 ring-hl" /> In progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-behind-soft" /> Behind
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-paper ring-1 ring-line" /> Pending
          </span>
        </div>
      </div>

      {courses.length === 0 ? (
        <EmptyState icon={BookOpen} title="No courses yet">
          Courses for this semester will show up here once added.
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-3">
          {courses.map((course) => (
            <CourseProgressCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  )
}

const SideColumn = ({ profile }: { profile: UserProfile }) => {
  const { stats } = profile
  if (!stats) return null
  return (
    <div className="flex flex-col gap-4">
      <Card className="p-5">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[16px] font-semibold">Badges</h2>
          <span className="text-[12px] text-ink-2">
            {stats.badges.filter((b) => b.earned).length} of {stats.badges.length}
          </span>
        </div>
        <ul className="grid grid-cols-3 gap-y-4">
          {stats.badges.map((badge) => (
            <li key={badge.id} className="flex flex-col items-center gap-1 text-center">
              <img
                src={badgeImage(badge.id)}
                alt=""
                width={56}
                height={56}
                className={cn('size-14 rounded-full object-cover', !badge.earned && 'opacity-35 grayscale')}
              />
              <span className={cn('text-[12px] font-semibold', !badge.earned && 'text-ink-3')}>
                {badge.name}
                {badge.earned ? null : <span className="sr-only"> (locked)</span>}
              </span>
              <span className="text-[10px] text-ink-3">{badge.sub}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold">Reader stars</h2>
            <p className="text-[12px] text-ink-2">
              {stats.stars.title} · {stats.stars.points}/100 pts
            </p>
          </div>
          <Stars n={stats.stars.level} />
        </div>
        <ul className="mt-4 flex flex-col gap-3">
          {stats.stars.factors.map((f) => (
            <li key={f.label} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-medium">{f.label}</span>
                <span className="text-ink-2">{f.detail}</span>
              </div>
              <ProgressBar pct={f.pct} height={6} label={f.label} />
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

export const UserProfilePage = ({ userId }: { userId: string }) => {
  const { data: profile } = useSuspenseQuery(meQueries.userProfile(userId))
  const isDesktop = useIsDesktop()

  const body = profile.class ? (
    <>
      <KpiStrip profile={profile} />
      {isDesktop ? (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_350px]">
          <CoursesProgressSection profile={profile} />
          <SideColumn profile={profile} />
        </div>
      ) : (
        <>
          <CoursesProgressSection profile={profile} />
          <SideColumn profile={profile} />
        </>
      )}
    </>
  ) : (
    <EmptyState icon={BookOpen} title="No class attached">
      This account isn’t enrolled in a class yet.
    </EmptyState>
  )

  if (isDesktop) {
    return (
      <DesktopPage>
        <div className="flex flex-col gap-5">
          <TopBar />
          <ProfileHero profile={profile} />
          {body}
        </div>
      </DesktopPage>
    )
  }

  return (
    <MobileScreen>
      <TopBar />
      <ProfileHero profile={profile} />
      {body}
    </MobileScreen>
  )
}
