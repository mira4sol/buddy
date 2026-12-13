---
name: quad-database
description: Quad's PostgreSQL schema (23 tables), what is derived instead of stored, Drizzle conventions, migrations and common queries (current week, course progress). Read before changing server/src/db/schema.ts, writing queries, or adding any column or table.
---

# Quad: database design

The SQL below is the **reference design**. The source of truth in code is `server/src/db/schema.ts` (Drizzle); keep both in step. Migrations are generated with `pnpm db:generate` into `server/drizzle/` and applied with `pnpm db:migrate`. Never hand-edit generated migrations.

## Principles

- Every table backs something on a screen. If a value can be computed from existing rows, Redis, or code, **don't store it**.
- Before adding a table or column, check "Derived, not stored" below and say in the PR why it can't be derived.
- Primary keys: `uuid` with `gen_random_uuid()` (Drizzle `uuid().defaultRandom()`). Join tables use composite keys.
- snake_case plural tables and snake_case columns. Times are `timestamptz` (UTC); "today", weeks and streaks are computed in Africa/Lagos.
- `created_at` defaults to `now()`. No `updated_at` columns or triggers.
- Closed sets → Postgres enums. Open sets (badge codes, notification types, reward reasons) → `text`.
- XP and coins share one `rewards` ledger; totals are summed on read.
- Only services (and jobs/event consumers) query the database.

## Derived, not stored

| Shown in the app | Computed from |
| --- | --- |
| XP total, level, coin balance | `sum(xp)`, `sum(coins)` from `rewards`; level curve in code |
| Weekly XP, rank, change arrow | Redis `sg:lb:{w}` this week vs last week |
| Team match scores | members' `rewards.xp` for that week |
| Reader stars, tier, Night Owl | `reading_sessions.focused_seconds` and start times; tiers in code |
| Badge names, icons, rules | `server/src/utils/constants/badges.ts`; only `user_badges` is stored |
| Reaction and reply counts | `count(*)` on `post_reactions`, `post_replies` |
| Online now, rosters, heartbeats | Redis presence keys |
| Nudge limit (1 per pair per day) | Redis `sg:nudge:{from}:{to}`; the nudge itself is a notification |
| Current week per course | `semesters.starts_on` + today |
| Seats per table (6), team size (7), match prize (200 coins) | constants in code |

## Schema

```sql
create extension if not exists citext;   -- case-insensitive email; gen_random_uuid() is built in

create type user_role      as enum ('student', 'course_rep', 'admin');
create type lms_item_type  as enum ('reading', 'video', 'quiz', 'assignment', 'test');
create type clip_audience  as enum ('table', 'whisper', 'post');
create type post_type      as enum ('win', 'voice', 'note');
create type reaction_kind  as enum ('well_done', 'listened', 'saved');

-- Academic (M2)
create table schools (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,                 -- 'computing'
  name       text not null,                        -- 'School of Computing'
  image_url  text
);

create table departments (
  id         uuid primary key default gen_random_uuid(),
  school_id  uuid not null references schools(id),
  slug       text not null,
  name       text not null,
  unique (school_id, slug)
);

create table semesters (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,                -- '2026/27 First Semester'
  starts_on   date not null,
  ends_on     date not null,
  is_current  boolean not null default false
);
create unique index one_current_semester on semesters (is_current) where is_current;

create table courses (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,             -- 'STA 111'
  title          text not null,
  department_id  uuid references departments(id)   -- null = shared across departments
);

-- Identity (M1)
create table users (
  id                      uuid primary key default gen_random_uuid(),
  google_sub              text not null unique,    -- Google's permanent account id
  email                   citext not null unique check (email like '%@miva.edu.ng'),
  full_name               text not null,
  display_name            text not null,           -- 'David O.'
  avatar_url              text,
  role                    user_role not null default 'student',
  department_id           uuid references departments(id),
  programme               text,
  streak_days             int not null default 0,
  longest_streak          int not null default 0,
  last_read_on            date,                    -- last day with a tick, Africa/Lagos
  feed_seen_at            timestamptz not null default now(),
  show_activity_to_peers  boolean not null default true,
  created_at              timestamptz not null default now()
);
create index users_department_idx on users (department_id);

create table refresh_tokens (                      -- one per signed-in device, valid until sign-out
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  token_hash  text not null unique,                -- sha256, never the raw token
  user_agent  text,
  revoked_at  timestamptz,
  created_at  timestamptz not null default now()
);

create table enrollments (
  user_id      uuid not null references users(id) on delete cascade,
  course_id    uuid not null references courses(id),
  semester_id  uuid not null references semesters(id),
  primary key (user_id, course_id, semester_id)
);

-- LMS catalogue and ticks (M3)
create table course_weeks (                        -- one row per item in a course's week, tests included
  id           uuid primary key default gen_random_uuid(),
  course_id    uuid not null references courses(id),
  semester_id  uuid not null references semesters(id),
  week         smallint not null check (week between 1 and 20),
  week_title   text not null,                      -- 'Measures of dispersion'
  position     smallint not null default 1,        -- order in the week; tests use 99
  title        text not null,
  type         lms_item_type not null default 'reading',
  lms_url      text,
  xp_value     int not null default 20,
  unique (course_id, semester_id, week, position)
);

create table lms_progress (                        -- a row = ticked done
  user_id       uuid not null references users(id) on delete cascade,
  item_id       uuid not null references course_weeks(id) on delete cascade,
  completed_at  timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index lms_progress_user_time_idx on lms_progress (user_id, completed_at);

-- Reading (M5)
create table reading_tables (
  id             uuid primary key default gen_random_uuid(),
  department_id  uuid references departments(id),  -- null = the Library
  number         int not null,                     -- 'Table 4'
  course_id      uuid references courses(id),
  unique nulls not distinct (department_id, number)
);

create table reading_sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references users(id) on delete cascade,
  table_id         uuid not null references reading_tables(id),
  item_id          uuid references course_weeks(id),
  started_at       timestamptz not null default now(),
  ended_at         timestamptz,
  focused_seconds  int not null default 0           -- written when the session ends
);
create unique index one_open_session_per_user on reading_sessions (user_id) where ended_at is null;
create index open_sessions_by_table on reading_sessions (table_id) where ended_at is null;
create index sessions_user_time_idx on reading_sessions (user_id, started_at);

-- Voice (M6)
create table voice_clips (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references users(id) on delete cascade,
  audience        clip_audience not null,
  table_id        uuid references reading_tables(id),
  target_user_id  uuid references users(id),       -- whisper recipient
  storage_key     text not null unique,
  duration_ms     int not null check (duration_ms between 300 and 60000),
  transcript      text,
  expires_at      timestamptz,                     -- null = keep (attached to a post)
  hidden_at       timestamptz,
  created_at      timestamptz not null default now(),
  check ((audience = 'whisper') = (target_user_id is not null))
);
create index clips_table_time_idx on voice_clips (table_id, created_at desc);

-- Rewards and badges (M7)
create table rewards (                             -- one ledger for XP and coins
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  xp          int not null default 0,
  coins       int not null default 0,
  reason      text not null,                       -- 'item_completed', 'team_win'
  source_id   uuid not null,
  week_start  date not null,                       -- Monday, Africa/Lagos
  created_at  timestamptz not null default now(),
  unique (user_id, reason, source_id)              -- never awarded twice
);
create index rewards_user_week_idx on rewards (user_id, week_start);

create table user_badges (
  user_id     uuid not null references users(id) on delete cascade,
  badge_code  text not null,
  earned_at   timestamptz not null default now(),
  primary key (user_id, badge_code)
);

-- Teams (M9)
create table teams (
  id             uuid primary key default gen_random_uuid(),
  name           text not null unique,
  department_id  uuid references departments(id)
);

create table team_members (
  team_id  uuid not null references teams(id) on delete cascade,
  user_id  uuid not null unique references users(id) on delete cascade, -- one team per user
  primary key (team_id, user_id)
);

create table team_matches (
  id              uuid primary key default gen_random_uuid(),
  week_start      date not null,
  team_a_id       uuid not null references teams(id),
  team_b_id       uuid not null references teams(id),
  winner_team_id  uuid references teams(id),
  check (team_a_id <> team_b_id),
  unique (week_start, team_a_id),
  unique (week_start, team_b_id)
);

-- Invite links (M1)
create table invite_links (
  id             uuid primary key default gen_random_uuid(),
  token          text not null unique,             -- /join/:token
  label          text not null,
  department_id  uuid not null references departments(id),
  programme      text not null,
  semester_id    uuid not null references semesters(id),
  team_id        uuid references teams(id),
  expires_at     timestamptz,
  revoked_at     timestamptz,
  created_by     uuid not null references users(id),
  created_at     timestamptz not null default now()
);

create table invite_link_courses (
  invite_link_id  uuid not null references invite_links(id) on delete cascade,
  course_id       uuid not null references courses(id),
  primary key (invite_link_id, course_id)
);

alter table users add column invite_link_id uuid references invite_links(id);

-- Feed and notifications (M10, M11)
create table posts (
  id             uuid primary key default gen_random_uuid(),
  author_id      uuid not null references users(id) on delete cascade,
  type           post_type not null,
  course_id      uuid references courses(id),
  department_id  uuid references departments(id),  -- author's, for 'My department'
  team_id        uuid references teams(id),        -- author's, for 'My team'
  body           text,
  clip_id        uuid references voice_clips(id),
  xp_awarded     int,
  source_id      uuid unique,                      -- the tick behind an automatic win post
  hidden_at      timestamptz,
  created_at     timestamptz not null default now(),
  check ((type = 'voice') = (clip_id is not null))
);
create index posts_feed_idx      on posts (created_at desc, id) where hidden_at is null;
create index posts_feed_dept_idx on posts (department_id, created_at desc) where hidden_at is null;
create index posts_feed_team_idx on posts (team_id, created_at desc) where hidden_at is null;

create table post_reactions (
  post_id  uuid not null references posts(id) on delete cascade,
  user_id  uuid not null references users(id) on delete cascade,
  kind     reaction_kind not null,
  primary key (post_id, user_id, kind)
);

create table post_replies (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references posts(id) on delete cascade,
  author_id   uuid not null references users(id) on delete cascade,
  body        text not null,
  hidden_at   timestamptz,
  created_at  timestamptz not null default now()
);
create index replies_post_idx on post_replies (post_id, created_at);

create table notifications (                       -- nudges, read-with invites, badges, match results
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  type        text not null,
  payload     jsonb not null default '{}',
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index notifications_user_idx on notifications (user_id, created_at desc);
```

## Drizzle conventions

- Pass `casing: 'snake_case'` to both `drizzle()` in `db/index.ts` and `defineConfig` in `drizzle.config.ts`, so TS fields are camelCase and columns snake_case without naming each column twice.
- Define enums once with `pgEnum` and reuse them; derive TS unions from them (`(typeof userRole.enumValues)[number]`).
- Row types come from the schema: `type User = typeof users.$inferSelect`, `type NewUser = typeof users.$inferInsert`. Never hand-write a duplicate interface.
- Multi-step writes use `db.transaction(async (tx) => { … })`; pass `tx` down, don't mix `db` and `tx` in one transaction.
- Use the query builder or `sql\`\`` template; never build SQL strings by concatenation.
- Cursor pagination on `(created_at, id)`; never `OFFSET` for feeds.

```ts
export const lmsProgress = pgTable(
  'lms_progress',
  {
    userId: uuid().notNull().references(() => users.id, { onDelete: 'cascade' }),
    itemId: uuid().notNull().references(() => courseWeeks.id, { onDelete: 'cascade' }),
    completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index().on(t.userId, t.completedAt)],
)
```

## Common queries

Current week and per-course progress for a student (powers Up next and "Your courses"):

```sql
with cur as (
  select id as semester_id,
         least(greatest(((now() at time zone 'Africa/Lagos')::date - starts_on) / 7 + 1, 1), 20) as week
  from semesters where is_current
)
select c.id, c.code, c.title, cur.week as current_week,
       min(w.week_title) filter (where w.week = cur.week)         as current_week_title,
       count(w.id)                                                as total_items,
       count(p.item_id)                                           as done_items,
       round(100.0 * count(p.item_id) / nullif(count(w.id), 0))   as percent_done,
       count(w.id)      filter (where w.week = cur.week)          as week_items,
       count(p.item_id) filter (where w.week = cur.week)          as week_done,
       count(w.id) filter (where w.week < cur.week and p.item_id is null) as overdue_items
from enrollments e
join cur on cur.semester_id = e.semester_id
join courses c on c.id = e.course_id
left join course_weeks w on w.course_id = c.id and w.semester_id = cur.semester_id
left join lms_progress p on p.item_id = w.id and p.user_id = $1
where e.user_id = $1
group by c.id, c.code, c.title, cur.week
order by percent_done asc nulls first;
```

Assumption: every course advances one week every 7 days from `starts_on`. If Miva weeks become irregular (breaks, a test week that pushes week 5 back), add `starts_on date` to `course_weeks` and pick the latest item with `starts_on <= current_date`.

XP and coins: `select coalesce(sum(xp),0), coalesce(sum(coins),0) from rewards where user_id = $1` (add `and week_start = $2` for weekly XP).

## Add later, only when needed

- `reports` table, when moderation needs a queue.
- `pg_trgm` indexes, when `ILIKE` search gets slow.
- A transactional outbox, if losing an event after a crash ever matters.
- Cached totals in Redis, if summing `rewards` ever gets slow.
