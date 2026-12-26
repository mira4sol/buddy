---
name: quad-database
description: Quad's PostgreSQL schema (20 tables), what is derived instead of stored, and the rules behind XP, the week read, active semesters, academic calendars and ticks. Read before changing server/src/db/schema.ts, writing queries, or adding any column or table.
---

# Quad: database design

The source of truth is `server/src/db/schema.ts` (Drizzle). This file explains the design; columns, checks and indexes are only listed where they carry a rule. Migration workflow: see `database-engineering`.

## Principles

- Every table backs something on a screen. If a value can be computed from existing rows or code, **don't store it**.
- Before adding a table or column, check "Derived, not stored" below and say in the PR why it can't be derived.
- Primary keys: `uuid` defaulting to random. Join tables use composite keys.
- snake_case plural tables and snake_case columns. Times are `timestamptz` (UTC). A value that is a calendar day (`starts_on`, `expires_on`, `xp_events.day`) is a `date` in Africa/Lagos.
- `created_at` defaults to `now()`. No `updated_at` columns or triggers.
- Closed sets are Postgres enums.
- Only services (and scripts in `src/db/`) query the database.

## Hierarchy

```
universities → academic_calendars ─────────────────────────┐
             └→ schools → departments → classes → class_terms → courses → course_weeks → week_items
                                          ├── study_groups
                                          ├── invite_links (class or standalone admin)
                                          └── class_members → users
```

- An **academic calendar** belongs to a university (`semester`, `session`, `starts_on`, `ends_on`, `weeks`) and is shared by every school, department and class in that university. Creating a new semester only allows current or upcoming calendars (`ends_on >= today`).
- A **class** is one set of students in a department ("May 2026 cohort"). Several run side by side, e.g. one in 100L first semester and one in 100L second semester.
- A **term** (`class_terms`) links a class + `level` to an `academic_calendars` row. Courses belong to a term, so every semester keeps its own courses and ticks while dates stay synced to the university calendar.
- A user is in **one** class and sees nothing outside it.

## Tables

| Table | Holds | Rules worth knowing |
| --- | --- | --- |
| `universities`, `schools`, `departments` | the academic tree | names unique within their parent; `universities` carries `email_domain` (lowercase, no `@`) and `strict_domain` (default `false`; when `true`, `email_domain` is required and class sign-in/sign-up enforces a verified Google Workspace account on that domain); a department has a `programme` |
| `academic_calendars` | `university_id`, `name`, `semester` (1/2), `session` ("2026/2027"), `starts_on`, `ends_on`, `weeks` (12) | unique per `(university_id, semester, session)`; `ends_on > starts_on`; status (`upcoming`/`current`/`past`) is derived from Lagos today |
| `classes` | name and the XP settings `week_xp` (50), `assessment_xp` (100), `daily_login_xp` (5) | reps, moderators and admins change the XP |
| `class_terms` | `class_id`, `calendar_id`, `level`, `is_active` | unique per `(class_id, calendar_id)`; partial unique index `one_active_term_per_class`; semester dates come from `academic_calendars` |
| `users` | `google_sub`, `email` (citext), `full_name`, `avatar_url`, `whatsapp` (E.164), `is_admin` | `google_sub` is null until a seeded account first signs in; name and photo refresh at each sign-in; `whatsapp` is null until setup is done |
| `sessions` | one signed-in device, `expires_at` 30 weeks on | the JWT cookie names this row; deleting it ends the session |
| `study_groups` | "Study group 3", the student's team | name unique in the class |
| `invite_links` | `token`, `kind` (`class`, `admin`), `class_id` (nullable), `email` (citext, nullable), `label`, `expires_on` (last day it works, null = never), `used_at`, `revoked_at` | `class` invites require `class_id` and null `email`/`used_at`; `admin` invites require null `class_id`, an `email` lock, and are single-use (`used_at` set atomically on claim); status (`active`/`used`/`expired`/`revoked`) is derived |
| `class_members` | user (primary key), class, `role` (`student`, `moderator`, `rep`), `role_since`, `study_group_id`, `invite_link_id`, `feed_seen_at` | a composite foreign key keeps the group inside the member's class |
| `courses` | `term_id`, `code`, `title`, `units`, `kind` | code unique in the term |
| `course_weeks` | `week`, `title`, `xp` | created for every week when a course is added; a null `title` means not set up yet and can't be ticked; null `xp` uses the class setting |
| `week_items` | `type` (`lecture`, `assessment`), `position`, `title`, `kind`, `url`, `pdf_url`, `pdf_file_url`, `xp` | a week with no separate lectures has **one lecture with a null title**: the week itself. `xp` is for assessments only |
| `item_ticks` | a row = ticked done | primary key (user, item) |
| `xp_events` | the XP ledger: `kind` (`week`, `assessment`, `daily_login`), `xp`, `day`, `week_id`, `item_id` | partial unique indexes mean nothing is awarded twice; the amount is kept as earned, so changing a setting never rewrites history |
| `posts` | `kind` `win` (has `week_id`) or `note` (has `body`, `tag` `note`/`question`/`resource`/`announcement`, optional `course_id`, optional `pinned_at`, optional `edited_at`) | one win per author and week; only reps/moderators/admins can post `announcement` or pin |
| `post_reactions`, `post_replies` | one reaction per person; replies | |
| `notifications` | `nudge` or `reply`, with actor, `day`, `read_at` | one nudge per pair per day (partial unique index) |

## Rules

- **Finishing a week** = every lecture of it ticked. That earns the week's XP and posts a win. Unticking takes both back. Assessments don't count toward the week; each earns its own XP.
- **Daily XP:** the first `GET /me` of a Lagos day inserts the `daily_login` event. That row also means "active that day".
- **Week read** (`readWeek`) = the highest week N such that **every** course of the active term has weeks 1 to N finished, else 0. Week 2 everywhere plus week 4 of one course is still week 2.
- **Teaching week** (`currentWeek`) = `0` when Lagos today is before `academic_calendars.starts_on` (pre-semester — nothing is overdue or missed), otherwise weeks since `starts_on` plus one, clamped to `1..weeks`. It is about the calendar, not about the student.
- **Switching semester:** activate another term; everything the app shows follows it. XP totals stay with the student.
- **Editing a week** keeps the ids of items that stay, so ticks survive. Removing an item removes its ticks.

## Derived, not stored

| Shown in the app | Computed from |
| --- | --- |
| XP, weekly XP, rank, change arrow | `sum(xp_events.xp)`, by `day` for weeks |
| Level, coins, reader stars, badges | `server/src/utils/constants/game.ts` from XP and ticks |
| Streak, active days | distinct Lagos days across `daily_login` `xp_events` and `item_ticks` (`daysLast28` study days = `item_ticks`) |
| Week read, weeks done, progress % | ticks against the term's lectures |
| Study group score, "read today" | its members' XP and ticks |
| Invite status and "joined" count | `expires_on`, `used_at`, `revoked_at`; `count(*)` on `class_members.invite_link_id` (or `used_at` for admin invites) |
| Needs setup | a class member whose `whatsapp` is null (the setup page saves it together with the group) |
| New posts (notes only, not wins), unread bell | `class_members.feed_seen_at`; `notifications.read_at is null` |
| Reaction and reply counts | `count(*)` |

The shared queries for these are in `services/progress.service.ts` and `services/standings.service.ts`. Reuse them.

## Seed

`pnpm db:seed` (safe to run again) creates Miva University (`email_domain = 'miva.edu.ng'`, `strict_domain = true`), its `2026/2027 Second Semester` academic calendar (`2027-01-11` to `2027-04-11`, 12 teaching weeks), School of Computing → Artificial Intelligence → "May 2026 cohort" attached to that calendar at 100L, the 8 courses in `src/db/seed/courses.json` and Study groups 1–7. When `SEED_ADMIN_EMAIL` is set, it ensures a standalone single-use admin invite for that email (not attached to any university) and prints the full `${FRONTEND_URL}/join/<token>` link. `SEED_MODERATOR_EMAIL` becomes that class's moderator in Study group 1. `pnpm db:admin -- <email> [--remove]` toggles admin on an existing account; `pnpm db:reset` drops and recreates the local dev database.

## Add later, only when needed

- A `hidden_at` on posts and replies, when moderation needs to hide without deleting.
- `pg_trgm` indexes, when `ILIKE` search gets slow.
- Cached totals, if summing `xp_events` ever gets slow.
