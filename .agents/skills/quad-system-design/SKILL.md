---
name: quad-system-design
description: Quad's runtime design - processes, Google sign-in and 30-week cookie sessions, invite links and setup, permissions, the API surface, ticking and XP, security rules, configuration and deployment. Read before touching auth, permissions, endpoints, security or infra.
---

# Quad: system design

## Processes

One Express API (`server/src/index.ts`) and PostgreSQL. The client is a static build. There is no Redis, queue, socket server or job: everything is computed on read and fast enough for one class to a few thousand students.

The browser only ever talks to the client's own origin. `/api/*` is proxied to the API (Vite in development, a host rewrite in production), which keeps the session cookie first-party.

## Sign-in (Google, university-scoped domains & admin invites)

1. `GET /api/v1/auth/google[?invite=token]` puts state, nonce, the PKCE verifier and the invite in a signed 10-minute `quad_sign_in` cookie and redirects to Google. When `invite` is a live `class` invite whose university has `strict_domain = true`, it passes `hd=<email_domain>` as an account-picker hint; otherwise `hd` is omitted so admins and open-domain universities can pick any Google account.
2. Google returns to `GET /api/v1/auth/google/callback` (`GOOGLE_REDIRECT_URI`, which must be registered in Google Cloud). The server checks the state, exchanges the code, and verifies the ID token's signature, audience, issuer, nonce and `email_verified === true`.
3. Domain enforcement happens server-side in `auth.service.ts` per university: if the user's class (or the class invite they are claiming) belongs to a university with `strict_domain = true`, both `hd === email_domain` **and** `email.endsWith('@' + email_domain)` are required (never trust `hd` alone). Standalone app admins and non-strict universities have no domain restriction.
4. Known user → name and photo are refreshed. A seeded account is linked to its Google id on first sign-in. New user → needs a live invite: a `class` invite adds them to that class; an `admin` invite must match `invite.email` exactly, is claimed atomically once (`used_at`), and grants `is_admin = true` without attaching any university or class.
5. A `sessions` row is created and its id goes into an HS256 JWT in the `quad_session` cookie: httpOnly, SameSite=Lax, Secure in production, **30 weeks**.
6. The browser lands on `FRONTEND_URL`. Failures land on `${FRONTEND_URL}/login?error=CODE` (`CANCELLED`, `EMAIL_UNVERIFIED`, `DOMAIN_NOT_ALLOWED`, `NOT_MIVA_ACCOUNT`, `INVITE_REQUIRED`, `INVITE_INVALID`, `INVITE_EMAIL_MISMATCH`, `SIGN_IN_EXPIRED`, `ACCOUNT_MISMATCH`, `GOOGLE_FAILED`).

`requireAuth` verifies the JWT, then loads the session, user and role from the database on every request, so signing out and role changes apply at once.

## Setup

`GET /me` says `needsSetup`; the client then sends the student to `/setup`. `POST /me/setup` takes a WhatsApp number and a study group of their own class. It works once: later, the number changes with `PATCH /me` and the group can be changed by a moderator, class rep or admin (only an admin can assign an ungrouped student or clear their group).

WhatsApp numbers are stored as E.164. `080…` and `234…` become `+234…`; Nigerian numbers must match `+234[789][01]` plus 8 digits. The rule is in `utils/dto/people.dto.ts` and mirrored in the client's `lib/whatsapp.ts`.

## Permissions

| Action | Who |
| --- | --- |
| Read courses, boards, feed | members of that class |
| `/classes/:classId/*`: courses, weeks, XP, groups (including moving grouped students between groups), invite links | its moderators and rep, admins |
| Terms: add, edit, activate | its rep, admins |
| Make or remove a moderator | its rep, admins |
| Make or remove a rep; assign ungrouped students or remove someone's study group | admins |
| `/admin/*` | admins |

The class always comes from the route or the session, never the body. The client hides what a person can't do, but the API decides.

## API

Everything is under `/api/v1` and answers `{ success, message, code?, data }`. Route files are the list of endpoints; `scripts/test-api.ts` shows a working call to each.

| Router | Covers |
| --- | --- |
| `auth` | Google sign-in, invite preview, sign-out |
| `me` | me, setup, stats, notifications, courses, progress, leaderboards, classmates, search |
| `posts` | feed, reactions, replies, seen |
| `classes/:classId` | the class console (including available current/upcoming university calendars) |
| `admin` | overview, users, class & admin invites, universities & academic calendars, schools, departments, classes |

## Ticking

`PUT` / `DELETE /progress/:itemId`, in one transaction: write the tick, then award or take back XP. Lectures pay when the last one of their week is ticked, which also posts a win; assessments pay on their own. Unique indexes make repeats harmless. The client updates at once and rolls back on an error. See `quad-database` for the XP and week-read rules.

## Security

- CORS allows only `FRONTEND_URL` and `CLIENT_ORIGINS`, with credentials. Writes from any other origin are rejected (CSRF), on top of SameSite=Lax. Helmet is on.
- Rate limits: one for everything, a tighter one for sign-in.
- Every body, param and query goes through zod. Links must be http(s).
- Errors reach the client as a message and a code, never a stack trace.
- Secrets only through `utils/constants/Env.ts`, checked at startup. Never commit `.env`. `GOOGLE_TEST_URL` (a stand-in for Google) only works with `NODE_ENV=test`.
- WhatsApp numbers and emails are only sent to the class's rep and moderators, and to admins.

## Running and testing

- `cd server && pnpm db:setup` migrates and seeds (`pnpm db:reset` drops and recreates the local dev database first); `pnpm dev` listens on 8080. Set `FRONTEND_URL` (e.g. `http://localhost:3000`) and `SEED_ADMIN_EMAIL` in `server/.env` so the seed prints a live standalone admin invite link. The client needs `client/.env` (copy `.env.example`): `API_URL` is the server that `/api` is forwarded to.
- `npm run test:api` starts the real API on a spare port with its own `quad_test` database and a stand-in Google, calls every endpoint and drops the database. It fails when a route has no call.

## Deployment

- Client: static build (Vercel or Netlify). Put a rewrite from `/api/*` to the API's host **before** the single-page fallback.
- Server: `npm run build && npm start` with `NODE_ENV=production`, after `npm run db:migrate`. Set `CLIENT_ORIGINS` to the site and `GOOGLE_REDIRECT_URI` to `https://<site>/api/v1/auth/google/callback`, so cookies are set on the site's own origin.

## Later, when there is a need

Live updates (Socket.IO), Redis for cached boards, and a job queue were in the first design. Add each with the feature that needs it.
