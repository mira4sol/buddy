# Architecture

Buddy is split into two apps in one repo: a React single-page app in `client/` and a Node/Express API in `server/` backed by PostgreSQL.

## High-level layout

```mermaid
flowchart LR
    Browser["Browser (React SPA)"] -->|"Same-origin /api/v1/*"| Proxy["Vite dev proxy / Netlify _redirects"]
    Proxy -->|"HTTPS / HTTP"| Nginx["Nginx (production)"]
    Nginx --> API["Express 5 API (Node 22+)"]
    API -->|"Drizzle ORM (postgres.js)"| DB[("PostgreSQL 16")]
    Browser -->|"OAuth 2.0 + PKCE"| Google["Google OAuth"]
    Google -->|"Callback with code + state"| Proxy
```

The browser only talks to its own origin. In local dev, Vite forwards `/api/*` to `API_URL` (`http://localhost:8080`). In production, Netlify forwards `/api/*` to the VPS (`https://api.buddy.micro1.dev/api/:splat`). That keeps the session cookie first-party everywhere.

## Repository structure

```text
.
├── README.md
├── docs/
│   ├── architecture.md        # this file
│   └── system-design.md       # runtime, auth, XP, calendars, security, deploy
├── netlify.toml               # Netlify build config for client/
├── client/                    # React 19, Vite 8, TanStack Router + Query, Tailwind 4
│   ├── public/                # favicon.svg, og-image.jpg, _redirects, badge art
│   ├── vite.config.ts         # dev proxy (/api -> API_URL)
│   └── src/
│       ├── routes/            # thin TanStack file routes (routeTree.gen.ts is generated)
│       ├── pages/             # one folder per screen (auth, home, courses, course, ranks, stars, feed, me, class, admin)
│       ├── components/        # shared UI: ui/, layout/, invites/
│       ├── services/          # typed API calls (one file per domain)
│       ├── hooks/             # TanStack Query key/options factories + shared hooks
│       ├── store/             # Zustand (client-only UI state: toasts, PDF viewer, open class)
│       ├── lib/               # fetch wrapper, guards, date/Lagos helpers, formatters
│       └── types/             # API response types + UI types
└── server/                    # Node 22+, Express 5, Drizzle ORM, zod 4
    ├── drizzle/               # SQL migrations (0000_extensions .. 0003_*)
    ├── scripts/               # test-api.ts (full HTTP suite), fake-google.ts
    ├── pm2.config.cjs         # production process config
    └── src/
        ├── app.ts             # builds Express app (no listen, used by tests)
        ├── index.ts           # HTTP server startup + graceful shutdown
        ├── middlewares.ts     # helmet, cors, origin check, json limit, rate limit
        ├── routes.ts          # mounts /api/v1/* routers
        ├── routes/            # Express routers (path + middleware + controller only)
        ├── controllers/       # zod input validation -> call service -> apiResponse()
        ├── services/          # business logic, authorization checks, transactions, SQL
        ├── middlewares/       # requireAuth, requireAdmin, requireClassRole, handle, errors
        ├── db/                # schema.ts, index.ts, migrate.ts, reset.ts, admin.ts, seed/
        └── utils/             # dto/ (zod schemas), constants/ (Env, game rules), cookies, day
```

## Layer boundaries

### Server

```text
request -> middlewares -> routes/<module>.route.ts -> controllers/<module>.controller.ts -> services/<module>.service.ts -> db
```

- **Routes** bind paths, auth/role middleware, and controller handlers. No logic, no DB access.
- **Controllers** parse `body`, `params`, and `query` with zod via `handle()`, call one service function, and return data wrapped in `{ success, message, data }`.
- **Services** own business rules, ownership checks, transactions, and all Drizzle queries. Services never touch Express `req` or `res`.
- **Errors** are thrown as typed `AppError` subclasses (`BadRequestError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`). Express 5 forwards rejected async promises straight to `middlewares/errors.ts`, which maps them (along with `ZodError` and Postgres error codes `23505`/`23503`/`23514`) to clean JSON responses without leaking stack traces.

### Client

```text
routes/*.tsx -> pages/<screen>/ -> components/ + hooks/<module>/queries.ts -> services/<module>.service.ts -> lib/api.ts
```

- **Route files** stay thin: auth/role guards in `beforeLoad`, query prefetching in `loader`, and component wiring.
- **Server state** lives in TanStack Query (`hooks/*/queries.ts`). Never copied into Zustand or `useState`.
- **Client UI state** (toasts, open PDF modal, admin's selected class) lives in Zustand (`store/`).
- **Components** under `components/` take plain props and render; data fetching happens in pages/hooks.

## Domain data model

```mermaid
erDiagram
    universities ||--o{ academic_calendars : defines
    universities ||--o{ schools : contains
    schools ||--o{ departments : contains
    departments ||--o{ classes : runs
    classes ||--o{ class_terms : tracks
    academic_calendars ||--o{ class_terms : schedules
    classes ||--o{ study_groups : splits_into
    classes ||--o{ invite_links : issues
    classes ||--o{ class_members : enrolls
    users ||--o| class_members : joins
    users ||--o{ sessions : signs_in
    class_terms ||--o{ courses : contains
    courses ||--o{ course_weeks : breaks_into
    course_weeks ||--o{ week_items : lists
    users ||--o{ item_ticks : ticks
    week_items ||--o{ item_ticks : ticked_by
    users ||--o{ xp_events : earns
    classes ||--o{ posts : feeds
    posts ||--o{ post_reactions : gets
    posts ||--o{ post_replies : gets
    users ||--o{ notifications : receives
```

Twenty tables total, defined in `server/src/db/schema.ts`. Anything derivable (XP totals, levels, coins, streaks, reader stars, badges, week read, invite status, join counts) is computed on read instead of stored in duplicate columns.

## Modules

| Module | Server files | Responsibility |
| --- | --- | --- |
| `auth` | `auth.{route,controller,service}`, `google.service`, `session.service`, `invites.service` | Google OAuth + PKCE, university domain checks, class & admin invites, 30-week cookie sessions |
| `me` | `me.{route,controller,service}`, `progress.service`, `standings.service`, `search.service` | Profile, first-time setup, daily check-in XP, courses, ticks, leaderboards, nudges, notifications, search |
| `classes` | `classes.{route,controller}`, `terms.service`, `courses.service`, `groups.service`, `members.service`, `invites.service` | Class console: terms, courses/weeks/items, study groups, member roles, class invites, XP settings |
| `feed` | `feed.{route,controller,service}` | Class & team feed, automatic win posts, notes, reactions, replies, unread marker |
| `admin` | `admin.{route,controller,service}` | Overview stats, user directory, universities & academic calendars, schools/departments/classes, standalone admin invites |
