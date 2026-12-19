---
name: quad-system-design
description: Quad's runtime design - processes, Google sign-in with invite links, the sit/read/mark-done flow, Socket.IO rooms and events, domain events and consumers, scheduled jobs, Redis keys, security rules, scaling and deployment. Read before touching auth, realtime, jobs, Redis or infra.
---

# Quad: system design

## Processes

One server codebase, three processes sharing PostgreSQL, Redis and object storage.

| Process | Entry | Owns |
| --- | --- | --- |
| API | `src/index.ts` | REST under `/api/v1`, auth, validation, writes to Postgres, queues events after commit |
| Realtime gateway | `src/realtime/` (same process in dev, own process in prod) | Socket.IO connections, rooms, heartbeats, presence in Redis, broadcasts |
| Worker | `src/jobs/worker.ts` | BullMQ consumers for domain events, scheduled jobs, transcription |

External: Google Identity (sign-in), S3-compatible storage (Cloudflare R2), a speech-to-text API (provider not chosen; transcripts are optional).

## Sign-in (Google, Miva only, invite required)

1. Client shows "Sign in with Google" via Google Identity Services with the `hd=miva.edu.ng` hint.
2. Client sends the ID token to `POST /api/v1/auth/google` (and, on first sign-in, the invite token and the `teamId` the student picked).
3. Server verifies signature and audience (google-auth-library), then requires `email_verified`, `hd === 'miva.edu.ng'` **and** an email ending `@miva.edu.ng`. Otherwise `403 NOT_MIVA_ACCOUNT`. Never trust the `hd` hint alone.
4. Look up the user by `google_sub`. No user and no valid invite → `403 INVITE_REQUIRED`.
5. First sign-in with a valid invite, in one transaction: create the user with the link's department and programme, insert `enrollments` for the link's courses, add a `team_members` row for the picked study group, which must belong to the link's department (otherwise `400`); required when the class has groups.
6. Issue a 15-minute access JWT (kept in memory on the client) and a refresh token valid until sign-out (httpOnly, Secure, SameSite=Strict cookie; stored as a sha256 hash; rotated on each use; sign-out sets `revoked_at`).

## Sit, read, mark done

1. **Sit:** `POST /api/v1/tables/:id/sit`. In one transaction: lock the table, count open sessions (max 6), end the user's open session elsewhere, insert `reading_sessions`. Gateway moves the socket into `table:{id}` and broadcasts the roster.
2. **Read:** client emits `presence:heartbeat` every 20 s. The gateway refreshes presence and counts focus seconds in Redis. `focused_seconds` is written to the session row when it ends (leave, move, or the reaper).
3. **Mark done:** `POST /api/v1/me/lms/items/:id/complete` with `Idempotency-Key`. Checks: item belongs to an enrolled course, daily XP cap not reached. Insert `lms_progress` (the tick), commit, then queue `lms.item_completed`.
4. **Consumers** (worker, idempotent):
   - Gamification: insert a `rewards` row (unique on user + reason + source, so never twice), update `users.streak_days` / `longest_streak` / `last_read_on`, check badges, emit `xp:awarded`.
   - Ranks: `ZINCRBY` this week's sorted sets for the student, department, school and team.
   - Feed: create a win post when a week is finished or a streak milestone is hit (`posts.source_id` keeps it idempotent).
5. **Live update:** `xp:awarded` → `user:{id}`; roster → `table:{id}`; `team:status` → `team:{id}`; `feed:new_post` → `department:{id}`.

## Socket rooms and events

The client may only join rooms the server allows: its own `user:{id}`, its team, department, school, `campus`, and the one table where it has an open session.

| Room | Event | Payload | From |
| --- | --- | --- | --- |
| `campus` | `presence:counts` | total, perSchool[] | gateway, throttled ≤ every 5 s |
| `school:{id}` | `presence:counts` | perDepartment[], avatars | gateway |
| `table:{id}` | `table:roster` | members[] with item, minutes, status | rooms |
| `table:{id}` | `voice:talking` | userId, on | voice |
| `table:{id}` | `voice:clip_created` | id, user, durationMs, url, transcript? | voice |
| `user:{id}` | `xp:awarded` | xp, coins, reason, weekXp | gamification |
| `user:{id}` | `notification:new` | notification | notifications |
| `team:{id}` | `team:status` | readingCount, members[] | teams |
| `department:{id}` | `feed:new_post` | postId | feed |

Client → server: `presence:heartbeat` `{ where: 'campus' | 'school' | 'table', id }`, `voice:talking` `{ on }`. Validate every payload with zod.

**Voice v1** is clip-based push-to-talk: hold mic/Space → record locally (MediaRecorder, Opus/WebM) and emit `voice:talking` → on release upload `POST /api/v1/tables/:id/clips` → broadcast `voice:clip_created`. No WebRTC. Clips ≤ 60 s and ≤ 2 MB, audio MIME only, played through 10-minute signed URLs.

## Domain events

| Event | Queued by | Consumed by |
| --- | --- | --- |
| `lms.item_completed` | LMS service | gamification, ranks, feed |
| `session.ended` | rooms service, session reaper | gamification (reader stars, Night Owl badge) |
| `team.match_settled` | weekly close job | notifications |
| `post.created` / `post.reacted` | feed service | notifications |

Queue after commit. If a crash loses an event, re-queue it: consumers are idempotent.

## Scheduled jobs (Africa/Lagos)

| Job | When | Does |
| --- | --- | --- |
| Session reaper | every minute | ends sessions whose presence expired, writes `focused_seconds`, queues `session.ended` |
| Streak rollover | daily 00:05 | `streak_days = 0` where `last_read_on` < yesterday |
| Weekly close | Monday 00:00 | settles `team_matches` (winner + 200-coin `rewards` rows), pairs next week, opens new `sg:lb:{w}` keys |
| Clip expiry | hourly | deletes table/whisper clips past `expires_at` from storage and DB |

Every job must be safe to run twice.

## Redis keys

Prefix `sg:`. `{w}` = Monday of the week in Africa/Lagos (`2026-12-07`). Everything is rebuildable.

| Key | Type | Holds | TTL |
| --- | --- | --- | --- |
| `sg:presence:user:{userId}` | hash | where, socketCount, lastSeen | 60 s, refreshed by heartbeat |
| `sg:presence:campus`, `sg:presence:school:{id}`, `sg:presence:dept:{id}`, `sg:presence:library` | sorted set | userId → last heartbeat ms | prune > 60 s with `ZREMRANGEBYSCORE` |
| `sg:table:{tableId}:roster` | hash | userId → JSON(item, since, status) | deleted when empty |
| `sg:focus:{sessionId}` | string counter | focus seconds so far | until session ends |
| `sg:voice:talking:{tableId}` | set | userIds holding the mic | 10 s safety |
| `sg:lb:{w}:{metric}:all` / `:school:{id}` / `:dept:{id}` | sorted set | userId → weekly score (`metric` = lms \| stars) | 21 days (last week gives change arrows) |
| `sg:lb:{w}:schools` / `:depts:{schoolId}` / `:teams` | sorted set | aggregate scores | 21 days |
| `sg:progress:{w}:dept:{id}` | hash | done, due ("Progress this week 42%") | 21 days |
| `sg:nudge:{fromId}:{toId}` | string | blocks a second nudge today | until midnight WAT |
| `sg:rl:{action}:{userId}` | counter | rate-limit window | window |
| `sg:idem:{userId}:{key}` | string | stored response for `Idempotency-Key` | 24 h |
| `sg:cache:…` | string (JSON) | short caches (`home` 15 s, reference data 10 min) | as stated |

## Security

- HTTPS only; CORS restricted to the client origin (replace the current `origin: '*'` before production); helmet on.
- Every route except `/health` and `/api/v1/auth/*` requires the access JWT; role checks happen on the server.
- `/api/v1/admin/*`: admins only (includes moving a student to another group of their class or deleting their `team_members` row).
- `/api/v1/classes/:departmentId/*` (courses, weeks, groups, invite links): admin, or a `course_rep` of that department, or a `class_managers` row for it. Adding or removing managers: admin or that department's rep only. The server sets a class link's department from the route, never the body. A group can be deleted only when empty.
- Validate all input with zod; Drizzle parameterises queries (no string-built SQL).
- Rate limits: sign-in per IP; posts and clip uploads per user per minute; nudges one per pair per day.
- Anti-cheat for self-reported ticks: daily XP cap; flag outliers (e.g. 20 ticks in 10 minutes) for admins.
- Privacy: "Needs a push" lists only users with `show_activity_to_peers = true`; support data export and deletion (Nigeria Data Protection Act 2023).
- Moderation v1: admins set `hidden_at` on posts, replies, clips.
- Secrets only through `utils/constants/Env.ts` (validated with zod at startup); never commit `.env`.

## Scaling and deployment

- Assume ~5,000 students, up to ~1,000 online at peak: one API + one gateway instance is enough. API is stateless; gateway uses sticky sessions + Redis adapter.
- Presence writes go to Redis only; broadcasts are throttled per room.
- Client: static build on a CDN (Cloudflare Pages or Vercel). Server: one Docker image, three start commands (API, gateway, worker). Managed Postgres with point-in-time recovery, managed Redis, Cloudflare R2.
- CI: typecheck, lint, test, build, run migrations, deploy (dev, staging, prod).
