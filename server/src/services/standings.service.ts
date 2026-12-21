import { sql } from 'drizzle-orm'
import { db } from '@/db'
import type { StudyStats } from '@/utils/constants/game'
import { addDays, dayKey, streaks, weekStart } from '@/utils/day'
import { activeTerm } from './terms.service'

// Class-wide numbers behind ranks, stars, badges and groups. A class is a few
// hundred people at most, so each is one grouped query over the whole class.

/**
 * Per student: the week they have read up to and how many course-weeks they
 * finished. "Read up to week N" means every course's weeks 1..N are done: week 2
 * of every course plus week 4 of one course is still week 2. Weeks nobody has
 * titled yet don't count either way.
 */
export const readWeeks = async (termId: string, classId: string, userId?: string) => {
  const rows = await db.execute<{ userId: string; readWeek: number; weeksDone: number }>(sql`
    with ready as (
      select w.id, w.week, count(i.id) as lectures
      from course_weeks w
      join courses c on c.id = w.course_id
      join week_items i on i.week_id = w.id and i.type = 'lecture'
      where c.term_id = ${termId} and w.title is not null
      group by w.id
    ),
    ticked as (
      select k.user_id, i.week_id, count(*) as lectures
      from item_ticks k
      join week_items i on i.id = k.item_id and i.type = 'lecture'
      join ready r on r.id = i.week_id
      group by k.user_id, i.week_id
    )
    select m.user_id as "userId",
           coalesce(min(r.week) filter (where coalesce(t.lectures, 0) < r.lectures) - 1, max(r.week), 0)::int as "readWeek",
           (count(*) filter (where t.lectures = r.lectures))::int as "weeksDone"
    from class_members m
    left join ready r on true
    left join ticked t on t.user_id = m.user_id and t.week_id = r.id
    where m.class_id = ${classId} ${userId ? sql`and m.user_id = ${userId}` : sql``}
    group by m.user_id`)
  return new Map(rows.map((r) => [r.userId, r]))
}

/** Everyone in the class with their group, XP totals, streak days and week read. */
const classTable = async (classId: string) => {
  const today = dayKey()
  const monday = weekStart(today)
  const term = await activeTerm(classId)
  const [people, weeks] = await Promise.all([
    db.execute<{
      userId: string
      name: string
      avatar: string | null
      groupId: string | null
      groupName: string | null
      joinedDay: string
      xpAll: number
      xpWeek: number
      xpLastWeek: number
      xpAllAt: string | null
      xpWeekAt: string | null
      xpLastWeekAt: string | null
      xpBeforeWeekAt: string | null
      loginDays: Array<string>
      days: Array<string>
      itemsWeek: number
    }>(sql`
      select u.id as "userId", u.full_name as name, u.avatar_url as avatar,
             g.id as "groupId", g.name as "groupName",
             (m.joined_at at time zone 'Africa/Lagos')::date::text as "joinedDay",
             coalesce(x.total, 0)::int as "xpAll",
             coalesce(x.week, 0)::int as "xpWeek",
             coalesce(x.last_week, 0)::int as "xpLastWeek",
             x.total_at as "xpAllAt",
             x.week_at as "xpWeekAt",
             x.last_week_at as "xpLastWeekAt",
             x.before_week_at as "xpBeforeWeekAt",
             coalesce(x.login_days, '{}') as "loginDays",
             coalesce(k.days, '{}') as days,
             coalesce(k.this_week, 0)::int as "itemsWeek"
      from class_members m
      join users u on u.id = m.user_id
      left join study_groups g on g.id = m.study_group_id
      left join lateral (
        select sum(e.xp) as total,
               sum(e.xp) filter (where e.day >= ${monday}::date) as week,
               sum(e.xp) filter (where e.day >= ${addDays(monday, -7)}::date and e.day < ${monday}::date) as last_week,
               to_char((max(e.created_at) filter (where e.xp > 0)) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as total_at,
               to_char((max(e.created_at) filter (where e.day >= ${monday}::date and e.xp > 0)) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as week_at,
               to_char((max(e.created_at) filter (where e.day >= ${addDays(monday, -7)}::date and e.day < ${monday}::date and e.xp > 0)) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as last_week_at,
               to_char((max(e.created_at) filter (where e.day < ${monday}::date and e.xp > 0)) at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as before_week_at,
               array_agg(distinct e.day::text) filter (where e.kind = 'daily_login') as login_days
        from xp_events e where e.user_id = u.id
      ) x on true
      left join lateral (
        select array_agg(distinct d.day::text) as days, count(*) filter (where d.day >= ${monday}::date) as this_week
        from (select (completed_at at time zone 'Africa/Lagos')::date as day from item_ticks where user_id = u.id) d
      ) k on true
      where m.class_id = ${classId}
      order by u.full_name`),
    term ? readWeeks(term.id, classId) : new Map<string, { readWeek: number; weeksDone: number }>(),
  ])
  return people.map((p) => ({
    ...p,
    streak: streaks([...p.days, ...p.loginDays], today).current,
    lastTickDay: [...p.days].sort().at(-1) ?? null,
    readWeek: weeks.get(p.userId)?.readWeek ?? 0,
    weeksDone: weeks.get(p.userId)?.weeksDone ?? 0,
  }))
}

type Row = Awaited<ReturnType<typeof classTable>>[number]
export type Period = 'week' | 'all'
export type BoardSort = 'xp' | 'week'

const xpIn = (row: Row, period: Period) => (period === 'week' ? row.xpWeek : row.xpAll)
const xpAt = (row: Row, period: Period) => (period === 'week' ? row.xpWeekAt : row.xpAllAt)
/** XP the board would have shown a week ago, for the change arrows. */
const xpBefore = (row: Row, period: Period) => (period === 'week' ? row.xpLastWeek : row.xpAll - row.xpWeek)
const xpBeforeAt = (row: Row, period: Period) => (period === 'week' ? row.xpLastWeekAt : row.xpBeforeWeekAt)

/** Earlier timestamp wins a tie; null sorts after any timestamp. */
const compareEarlier = (a: string | null, b: string | null) => {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a.localeCompare(b)
}

const ranksBy = (rows: Array<Row>, value: (row: Row) => number, reachedAt: (row: Row) => string | null) =>
  new Map(
    [...rows]
      .sort((a, b) => value(b) - value(a) || compareEarlier(reachedAt(a), reachedAt(b)) || a.name.localeCompare(b.name))
      .map((r, i) => [r.userId, i + 1])
  )

/** The whole class in order, by XP or by the week each person has read up to. */
export const getLeaderboard = async (classId: string, sort: BoardSort, period: Period) => {
  const rows = await classTable(classId)
  const before = ranksBy(
    rows,
    (r) => xpBefore(r, period),
    (r) => xpBeforeAt(r, period)
  )
  const hadBoard = rows.some((r) => xpBefore(r, period) > 0)
  const ordered = [...rows].sort(
    (a, b) =>
      (sort === 'week' ? b.readWeek - a.readWeek || b.weeksDone - a.weeksDone : 0) ||
      xpIn(b, period) - xpIn(a, period) ||
      compareEarlier(xpAt(a, period), xpAt(b, period)) ||
      b.readWeek - a.readWeek ||
      a.name.localeCompare(b.name)
  )
  return ordered.map((r, i) => ({
    rank: i + 1,
    userId: r.userId,
    name: r.name,
    avatar: r.avatar,
    groupId: r.groupId,
    groupName: r.groupName,
    xp: xpIn(r, period),
    readWeek: r.readWeek,
    weeksDone: r.weeksDone,
    itemsThisWeek: r.itemsWeek,
    streak: r.streak,
    change: sort === 'xp' && hadBoard ? (before.get(r.userId) ?? i + 1) - (i + 1) : 0,
  }))
}

/** Study groups by their members' XP this week, with who has read today. */
export const getGroupBoard = async (classId: string) => {
  const today = dayKey()
  const groups = new Map<
    string,
    { id: string; name: string; xp: number; reachedAt: string | null; members: Array<{ name: string; avatar: string | null }>; readToday: number }
  >()
  for (const r of await classTable(classId)) {
    if (!r.groupId || !r.groupName) continue
    const group = groups.get(r.groupId) ?? { id: r.groupId, name: r.groupName, xp: 0, reachedAt: null, members: [], readToday: 0 }
    group.xp += r.xpWeek
    if (r.xpWeekAt && (!group.reachedAt || r.xpWeekAt > group.reachedAt)) group.reachedAt = r.xpWeekAt
    group.members.push({ name: r.name, avatar: r.avatar })
    if (r.lastTickDay === today) group.readToday += 1
    groups.set(r.groupId, group)
  }
  return [...groups.values()]
    .sort((a, b) => b.xp - a.xp || compareEarlier(a.reachedAt, b.reachedAt) || a.name.localeCompare(b.name, 'en', { numeric: true }))
    .map(({ reachedAt: _reachedAt, ...group }) => group)
}

/** Days without a tick before a classmate is listed under "Needs a push". */
const QUIET_DAYS = 5

export const getQuietClassmates = async (classId: string, viewerId: string) => {
  const today = dayKey()
  const limit = addDays(today, -QUIET_DAYS)
  const [rows, nudged] = await Promise.all([
    classTable(classId),
    db.execute<{ userId: string }>(
      sql`select user_id as "userId" from notifications where actor_id = ${viewerId} and type = 'nudge' and day = ${today}::date`
    ),
  ])
  const done = new Set(nudged.map((n) => n.userId))
  return rows
    .filter((r) => r.userId !== viewerId && (r.lastTickDay ?? r.joinedDay) <= limit)
    .sort((a, b) => (a.lastTickDay ?? '').localeCompare(b.lastTickDay ?? ''))
    .map((r) => ({ userId: r.userId, name: r.name, avatar: r.avatar, lastTickDay: r.lastTickDay, nudgedToday: done.has(r.userId) }))
}

const emptyStats: StudyStats = {
  lecturesDone: 0, lecturesTotal: 0, assessmentsDone: 0, assessmentsTotal: 0, weeksDone: 0, weeksOnTime: 0, weeksDue: 0,
  daysLast28: 0, bestStreak: 0, currentStreak: 0, activeDays: [], nightTicks: 0, earlyTicks: 0, ticks: 0,
}

/** What stars and badges are computed from, per student, for the active semester. */
export const studyStats = async (classId: string, userId?: string) => {
  const today = dayKey()
  const term = await activeTerm(classId)
  const termId = term?.id ?? null
  const dueWeekCutoff = term ? (term.status === 'past' ? term.weeks + 1 : term.currentWeek) : 0
  const only = (column: string) => (userId ? sql`and ${sql.raw(column)} = ${userId}` : sql``)
  const [totals, ticks, logins, weeks] = await Promise.all([
    db.execute<{ lectures: number; assessments: number; weeksDue: number }>(sql`
      select (count(*) filter (where i.type = 'lecture'))::int as lectures,
             (count(*) filter (where i.type = 'assessment'))::int as assessments,
             (count(distinct w.id) filter (where w.week < ${dueWeekCutoff}))::int as "weeksDue"
      from week_items i
      join course_weeks w on w.id = i.week_id and w.title is not null
      join courses c on c.id = w.course_id
      where c.term_id = ${termId}`),
    db.execute<{
      userId: string; lectures: number; assessments: number; ticks: number; night: number; early: number; days: Array<string>
    }>(sql`
      select m.user_id as "userId",
             (count(k.item_id) filter (where i.type = 'lecture' and c.term_id = ${termId}))::int as lectures,
             (count(k.item_id) filter (where i.type = 'assessment' and c.term_id = ${termId}))::int as assessments,
             count(k.item_id)::int as ticks,
             (count(*) filter (where l.hour >= 22 or l.hour < 5))::int as night,
             (count(*) filter (where l.hour >= 5 and l.hour < 9))::int as early,
             coalesce(array_agg(distinct l.day::text) filter (where l.day is not null), '{}') as days
      from class_members m
      left join item_ticks k on k.user_id = m.user_id
      left join week_items i on i.id = k.item_id
      left join course_weeks w on w.id = i.week_id
      left join courses c on c.id = w.course_id
      left join lateral (
        select extract(hour from k.completed_at at time zone 'Africa/Lagos') as hour,
               (k.completed_at at time zone 'Africa/Lagos')::date as day
      ) l on k.item_id is not null
      where m.class_id = ${classId} ${only('m.user_id')}
      group by m.user_id`),
    db.execute<{ userId: string; days: Array<string> }>(sql`
      select m.user_id as "userId",
             coalesce(array_agg(distinct e.day::text) filter (where e.day is not null), '{}') as days
      from class_members m
      left join xp_events e on e.user_id = m.user_id and e.kind = 'daily_login'
      where m.class_id = ${classId} ${only('m.user_id')}
      group by m.user_id`),
    db.execute<{ userId: string; done: number; onTime: number }>(sql`
      select f.user_id as "userId", count(*)::int as done,
             (count(*) filter (where f.week < ${dueWeekCutoff} and f.finished < ${term?.startsOn ?? today}::date + f.week * 7))::int as "onTime"
      from (
        select k.user_id, w.week, (max(k.completed_at) at time zone 'Africa/Lagos')::date as finished
        from item_ticks k
        join week_items i on i.id = k.item_id and i.type = 'lecture'
        join course_weeks w on w.id = i.week_id and w.title is not null
        join courses c on c.id = w.course_id and c.term_id = ${termId}
        where true ${only('k.user_id')}
        group by k.user_id, w.id
        having count(*) = (select count(*) from week_items x where x.week_id = w.id and x.type = 'lecture')
      ) f
      group by f.user_id`),
  ])
  const total = totals[0]
  const loginsOf = new Map(logins.map((l) => [l.userId, l.days]))
  const weeksOf = new Map(weeks.map((w) => [w.userId, w]))
  const since = addDays(today, -27)
  return new Map(
    ticks.map((t): [string, StudyStats] => {
      const activeDays = [...new Set([...t.days, ...(loginsOf.get(t.userId) ?? [])])].sort()
      const streak = streaks(activeDays, today)
      return [
        t.userId,
        {
          lecturesDone: t.lectures,
          lecturesTotal: total?.lectures ?? 0,
          assessmentsDone: t.assessments,
          assessmentsTotal: total?.assessments ?? 0,
          weeksDone: weeksOf.get(t.userId)?.done ?? 0,
          weeksOnTime: weeksOf.get(t.userId)?.onTime ?? 0,
          weeksDue: total?.weeksDue ?? 0,
          daysLast28: t.days.filter((d) => d >= since).length,
          bestStreak: streak.best,
          currentStreak: streak.current,
          activeDays,
          nightTicks: t.night,
          earlyTicks: t.early,
          ticks: t.ticks,
        },
      ]
    })
  )
}

export const statsOf = async (classId: string, userId: string): Promise<StudyStats> =>
  (await studyStats(classId, userId)).get(userId) ?? emptyStats
