# System Design

## Runtime

Buddy runs as a single Node.js (Express 5) process talking directly to PostgreSQL 16. The client is a static Vite build served from a CDN (Netlify). There is no Redis, message queue, or WebSocket server right now — class sizes are in the hundreds to low thousands, so computing boards, progress, and stats directly in SQL keeps the stack small and easy to operate.

## Time zone

All timestamps are stored in UTC (`timestamptz`). Calendar days (`starts_on`, `ends_on`, `expires_on`, `xp_events.day`, `notifications.day`) are stored as plain Postgres `date` columns and computed in `Africa/Lagos` (`server/src/utils/day.ts` and `client/src/lib/date.ts`).

## Auth and sign-in flow

Buddy is invite-only and uses Google OAuth 2.0 (authorization code flow with PKCE, `state`, and `nonce`).

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Express API
    participant G as Google OAuth
    participant DB as PostgreSQL

    B->>API: GET /api/v1/auth/google[?invite=token]
    API->>DB: Lookup invite (optional hd domain hint)
    API-->>B: Set quad_sign_in cookie (10m) + 302 to Google
    B->>G: User picks Google account
    G-->>B: 302 /api/v1/auth/google/callback?code=...&state=...
    B->>API: GET /api/v1/auth/google/callback (with quad_sign_in)
    API->>G: Exchange code + PKCE verifier for ID token
    API->>API: Verify RS256 signature, aud, iss, nonce, email_verified
    API->>DB: Enforce university domain / claim invite / upsert user + create session
    API-->>B: Set quad_session cookie (30w, httpOnly, SameSite=Lax) + 302 to FRONTEND_URL
```

### University-scoped domain rules

Email domain restrictions live on `universities`, not in a global env var:

- `email_domain`: lowercase hostname without `@` (e.g. `miva.edu.ng`), nullable.
- `strict_domain`: boolean (default `false`; `true` for Miva University in the seed).

When a student signs up through a class invite (or signs back in while belonging to a class), the server checks that class's university:
- If `strict_domain = true`: requires `email_verified`, Google Workspace `hd === email_domain`, and `email.endsWith('@' + email_domain)`. `hd` alone is never trusted.
- If `strict_domain = false`: any verified Google account can join.

On `/auth/google?invite=<token>`, the server passes `hd=<email_domain>` as a Google account-picker hint only for live strict-domain class invites. On `/login` (no invite) and admin invites, `hd` is omitted so admins on personal Gmail accounts and students from other universities can choose their account.

### Class invites vs. standalone admin invites

`invite_links` handles both via `kind` (`'class' | 'admin'`):

- **Class invite (`kind = 'class'`)**: tied to a `class_id`, reusable by multiple students until `expires_on` passes or `revoked_at` is set.
- **Admin invite (`kind = 'admin'`)**: `class_id` is `null` (not attached to any university), locked to a specific `email`, and single-use (`used_at` is set atomically inside the sign-in transaction). Claiming it sets `users.is_admin = true` and sends the user straight to `/admin`.

### Sessions

A sign-in creates a row in `sessions` expiring 30 weeks ahead and stores an HS256 JWT (with `jti = session.id`) in the `quad_session` cookie (`httpOnly`, `SameSite=Lax`, `Secure` in production). `requireAuth` verifies the JWT and reads the session, user, and current class role from Postgres on every request, so sign-out and role changes take effect right away.

## Academic calendars and teaching weeks

Universities define semester windows in `academic_calendars` (`name`, `semester`, `session`, `starts_on`, `ends_on`, `weeks`). Every class term (`class_terms`) links a `level` to a `calendar_id` rather than duplicating dates.

- Updating a university's calendar dates automatically updates every class attached to it.
- Creating a new class or semester only accepts current or upcoming calendars (`ends_on >= today` in Lagos time). Past calendars are hidden in the picker and rejected with `400 CALENDAR_PAST`.
- **Teaching week (`currentWeek`)**: `0` when `today < starts_on` (pre-semester — nothing is overdue or missed; Home shows a countdown and an optional Week 1 head-start list), otherwise `floor((today - starts_on) / 7) + 1` clamped to `1..weeks`.
- **Week read (`readWeek`)**: highest week `N` where *every* course in the active term has weeks `1..N` completed; otherwise `0`.

## Ticking, XP, streaks, and coins

`PUT /api/v1/progress/:itemId` and `DELETE /api/v1/progress/:itemId` run inside one transaction with a `SELECT ... FOR UPDATE` lock on the user row so parallel clicks can't double-award or miss week completion:

- **Lectures**: finishing the last lecture of a titled week inserts a `week` row in `xp_events` (using the week's override XP or `classes.week_xp`, default `50`) and creates an automatic `win` post in the class feed. Unticking removes both.
- **Assessments**: earn XP on their own (override or `classes.assessment_xp`, default `100`).
- **Daily check-in**: the first `GET /api/v1/me` of a Lagos day inserts a `daily_login` event (`classes.daily_login_xp`, default `5`). Partial unique indexes (`xp_once_per_week`, `xp_once_per_item`, `xp_once_per_day`) enforce idempotency at the database level.
- **History safety**: `xp_events.xp` stores the amount earned at the time, so changing class XP settings later never rewrites past totals.
- **Derived stats**:
  - `coins = floor(totalXp / 10)`
  - `level`: `xpForLevel(L) = 50 * L * (L - 1)` (0, 100, 300, 600, ...)
  - `streak`: consecutive Lagos days present in `item_ticks` (daily login alone doesn't extend study streak)

## Permissions

| Area | Allowed |
| --- | --- |
| Student screens (`/`, `/courses`, `/ranks`, `/feed`, `/me`) | Members of that class (isolated per class) |
| Class console (`/classes/:classId/*`: courses, weeks, XP, groups, invites) | Class moderators, class rep, app admins |
| Class semesters & appointing/removing moderators | Class rep, app admins |
| Setting a class rep, moving students between study groups | App admins only |
| Admin console (`/admin/*`: overview, users, universities, calendars, schools, admin invites) | App admins only |

The class ID always comes from the route or the authenticated session, never the request body. Emails and WhatsApp numbers are only returned to class reps, moderators, and admins.

## Security

- **Helmet** security headers enabled.
- **CORS** restricted to `FRONTEND_URL` + `CLIENT_ORIGINS` with `credentials: true`.
- **CSRF origin check**: non-safe methods (`POST`, `PUT`, `PATCH`, `DELETE`) with an `Origin` header outside the allowlist are rejected (`403 BAD_ORIGIN`), layered on top of `SameSite=Lax`.
- **Rate limiting**: 600 req/min global limiter; 40 req/min on `/auth/google` and `/auth/google/callback`.
- **Input validation**: every body, param, query, and env variable is parsed with zod; external links must be `http:` or `https:`.
- **Secrets**: read once at boot in `server/src/utils/constants/Env.ts` and frozen; missing or invalid values crash startup immediately.

## Production deployment

- **Client (Netlify)**: `netlify.toml` builds `client/` with Node 22 into `client/dist`. `client/public/_redirects` proxies `/api/*` to `https://api.buddy.micro1.dev/api/:splat` (`200!`) before the SPA fallback (`/* /index.html 200`).
- **Server (VPS)**: built with `npm run build` (`dist/`), kept running under PM2 (`server/pm2.config.cjs`), fronted by Nginx + Let's Encrypt TLS on `api.buddy.micro1.dev`.
- **OAuth callback**: `GOOGLE_REDIRECT_URI` points to `https://<frontend-host>/api/v1/auth/google/callback` so the OAuth state and session cookies stay on the frontend's own origin.
