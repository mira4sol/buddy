# Buddy

Buddy is a gamified study tracker for university classes. Students open their courses week by week, read lectures on their school's LMS, and tick them off together to earn XP, streaks, coins, badges, and leaderboard spots with their study group.

It started for Miva University (`@miva.edu.ng`) and now supports multiple universities, each with its own email domain rule and academic calendars.

It is a **study tracker**, not an LMS — course reading still happens on the university's LMS, while Buddy links out to each lecture and keeps the class moving at the same pace.

## What's inside

- **Student screens:** Home (weekly checklist, pre-semester countdown, study calendar, daily check-in animation), Courses & lecture checklists with inline PDF viewer, Ranks (XP, week read, reader stars, nudges, study group board), Class & team feed, Profile (`/me`).
- **Class console (`/class`):** for class reps and moderators to add courses (weeks 1–12 created automatically), edit weekly topics/links/assessments, manage study groups, set XP values, switch semesters, and generate class invite links.
- **Admin console (`/admin`):** overview charts, user directory with CSV export, universities (email domain rules + shared academic calendars), schools/departments/classes tree, and standalone admin invite links.

## Architecture & system design

```mermaid
flowchart LR
    Browser["Browser (React 19 + TanStack)"] -->|"/api/v1/*"| Proxy["Vite Proxy (dev) / Netlify _redirects (prod)"]
    Proxy --> Server["Express 5 API (Node 22+)"]
    Server -->|"Drizzle ORM"| PG[("PostgreSQL 16")]
    Browser <-->|"Google OAuth 2.0 + PKCE"| Google["Google"]
```

- **Frontend (`client/`):** React 19, Vite 8, TanStack Router (file-based), TanStack Query v5, Tailwind CSS 4, Zustand, TypeScript.
- **Backend (`server/`):** Node.js 22+, Express 5, Drizzle ORM (`postgres`), zod 4, `jose` (JWT cookies), TypeScript.
- **Database:** PostgreSQL 16 (20 tables).

For the full breakdown, see:
- [docs/architecture.md](docs/architecture.md) — repo layout, client/server layers, ER diagram, and module boundaries.
- [docs/system-design.md](docs/system-design.md) — Google OAuth flow, university domain rules, admin invites, academic calendars, XP/streak math, permissions, and deployment.

## Prerequisites

- **Node.js 22+**
- **pnpm** (or `npm`)
- **PostgreSQL 16** running locally
- A **Google Cloud OAuth 2.0 Web Client** (Client ID + Client Secret)

## Running locally

### 1. Clone the repo

```bash
git clone git@github.com:mira4sol/buddy.git
cd buddy
```

### 2. Backend (`server/`)

Install dependencies and create your `.env`:

```bash
cd server
pnpm install
cp .env.example .env
```

Edit `server/.env` and fill in:
- `DATABASE_URL` — your local Postgres connection string (e.g. `postgresql://postgres:admin@localhost:5432/quad`)
- `FRONTEND_URL=http://localhost:3000`
- `CLIENT_ORIGINS=http://localhost:3000`
- `JWT_SECRET` — generate one with `openssl rand -base64 48`
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI=http://localhost:8080/api/v1/auth/google/callback`
- `SEED_ADMIN_EMAIL` — your Google email (can be Gmail) so the seed creates a standalone admin invite for you

In **Google Cloud Console → Credentials → your OAuth client → Authorized redirect URIs**, add:

```text
http://localhost:8080/api/v1/auth/google/callback
```

Run migrations and seed the database:

```bash
pnpm db:setup
```

That creates the database if it doesn't exist, applies all SQL migrations, seeds Miva University + its academic calendar + 8 courses + Study groups 1–7, and prints your live admin sign-up link at the end:

```text
Admin invite link (you@gmail.com): http://localhost:3000/join/<token>
```

Start the API (listens on `http://localhost:8080`):

```bash
pnpm dev
```

### 3. Frontend (`client/`)

In a second terminal:

```bash
cd client
pnpm install
cp .env.example .env
```

`client/.env` only needs one line for local dev:

```env
API_URL=http://localhost:8080
```

Start the dev server (listens on `http://localhost:3000`):

```bash
pnpm dev
```

Open the admin invite link printed by `pnpm db:seed`, sign in with Google, and you'll land in `/admin` where you can manage universities, academic calendars, schools, classes, and student invite links.

## Useful scripts

### Server (`cd server`)

| Command | What it does |
| --- | --- |
| `pnpm dev` | Run API with `tsx watch` on port `8080` |
| `pnpm build` | Compile TypeScript (`tsc` + `tsc-alias`) to `dist/` |
| `pnpm start` | Run compiled `dist/index.js` |
| `pnpm db:generate` | Generate a new Drizzle migration after editing `src/db/schema.ts` |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:seed` | Seed Miva University, courses, groups, and admin/moderator invites (idempotent) |
| `pnpm db:setup` | Run `db:migrate` then `db:seed` |
| `pnpm db:reset` | Drop and recreate the local database (blocked in production) |
| `pnpm db:admin -- <email> [--remove]` | Promote or demote an existing user as app admin |
| `pnpm test` | Run typecheck + full HTTP API test suite against a throwaway `quad_test` database |

### Client (`cd client`)

| Command | What it does |
| --- | --- |
| `pnpm dev` | Vite dev server on `http://localhost:3000` (proxies `/api` to `API_URL`) |
| `pnpm build` | Production static build into `dist/` |
| `pnpm lint` | Run ESLint |
| `pnpm format` | Format with Prettier |
| `pnpm generate-routes` | Regenerate `src/routeTree.gen.ts` |

## Testing

The backend test suite starts the real API on a random port with a local fake Google OAuth server and a fresh `quad_test` Postgres database, calls every route, checks permissions/XP/domain rules, and fails if any route in `src/routes/` has no test call:

```bash
cd server
pnpm test
```

## Production notes

- **Frontend (Netlify):** configured via `netlify.toml` and `client/public/_redirects`, which proxies `/api/*` to the backend host with `200!` before the SPA fallback so auth cookies stay first-party.
- **Backend (VPS):** run `npm run build`, apply migrations with `npm run db:migrate`, and run with PM2 (`pm2 start pm2.config.cjs`) behind Nginx + HTTPS. Set `GOOGLE_REDIRECT_URI` to `https://<your-frontend-domain>/api/v1/auth/google/callback` and register that URI in Google Cloud Console.
