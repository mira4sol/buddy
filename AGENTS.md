# Quad: agent guide

Quad (working title) is a gamified study tracker for Miva University students. Students "walk" a virtual campus, sit at reading tables with classmates, tick off each week's LMS readings, and earn XP, streaks, coins and ranks with their study team.

This file is the entry point for any coding agent. It holds only the rules that apply everywhere. Details live in the skills below; read the matching skill **before** starting a task, and don't repeat its content elsewhere.

## Skills (`.agents/skills/`, also at `.claude/skills/`)

| Skill | Read it when you... |
| --- | --- |
| `quad-overview` | need to know what the product does, the screens, modules and domain words |
| `quad-architecture` | add or move files, create a module, wire routes, touch the client/server/shared layout |
| `quad-system-design` | work on auth, realtime (Socket.IO), events, jobs, Redis, security or deployment |
| `quad-database` | change the schema, write queries, add a migration, or decide what to store |
| `typescript-engineering` | write any TypeScript (always: rules, modern APIs, DRY, don'ts) |

## Stack

- **client/**: React 19, Vite 8, TanStack Router (file routes), Tailwind CSS 4, TypeScript (strict). Import alias `#/*` → `client/src/*`.
- **server/**: Node.js, Express 5, Drizzle ORM (`postgres` driver), zod 4, TypeScript (strict). Import alias `@/*` → `server/src/*`.
- **Data**: PostgreSQL 16, Redis 7 (presence, live leaderboards, queues), S3-compatible storage (voice clips).
- **Package manager**: pnpm.

## Commands

```bash
# client
cd client && pnpm dev            # http://localhost:3000
pnpm build | pnpm lint | pnpm format | pnpm generate-routes

# server
cd server && pnpm dev            # tsx watch src/index.ts
pnpm build                       # tsc + tsc-alias -> dist/
pnpm db:generate                 # drizzle-kit generate (after editing src/db/schema.ts)
pnpm db:migrate                  # apply migrations
```

## Rules that always apply

1. **Arrow functions everywhere** (`const fn = () => {}`), including React components and route handlers. Classes only for `Error` subclasses.
2. **Strict TypeScript, no `any`.** Use `unknown` and narrow. Types come from one source: zod schemas (API), Drizzle schema (DB).
3. **DRY.** Before writing a helper, type, constant or query, search for an existing one. One source of truth per fact.
4. **Modern, non-deprecated APIs only** (see `typescript-engineering`).
5. **Layers are strict:** route → controller → service → db. Only services touch the database.
6. **Validate every input** with zod at the boundary (HTTP body/params/query, socket payloads, env vars).
7. **Minimal schema:** don't store what can be computed (see `quad-database` → "Derived, not stored").
8. **Times:** store UTC `timestamptz`; compute "today", weeks and streaks in `Africa/Lagos`.
9. **Small, focused changes.** Don't modify unrelated files, configs or data unless asked. Don't add dependencies without a reason.
10. **Drizzle is the ORM.** Prisma packages are installed but unused; don't use them.

## Definition of done

- `pnpm build` (and `pnpm lint` on the client) pass with no new warnings.
- New behaviour has a targeted check (test or written manual steps).
- Errors are handled with proper status codes; no stack traces leak to clients.
- Any rule, path or schema change is reflected in the one skill that owns it.
