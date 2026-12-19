# Quad: agent guide

Quad (working title) is a gamified study tracker for Miva University students. Each class tracks its courses week by week: students tick off the LMS lectures and assessments they finish, and earn XP, streaks, coins and ranks with their study group.

This file is the entry point for any coding agent. It holds only the rules that apply everywhere. Details live in the skills below; read the matching skill **before** starting a task, and don't repeat its content elsewhere.

## Skills

Shared skills live in `.agents/skills/` (root). Team skills live next to the code in `client/.agents/skills/` and `server/.agents/skills/`. Each `.claude/skills` is a link to the `.agents/skills` beside it, so Claude Code, Cursor and Antigravity read the same files.

| Skill | Where | Read it when you... |
| --- | --- | --- |
| `quad-overview` | root | need to know what the product does, the screens, modules and domain words |
| `quad-architecture` | root | add or move files, create a module, wire routes, touch the client/server/shared layout |
| `quad-system-design` | root | work on auth, sessions, permissions, the API surface, security or deployment |
| `quad-database` | root | need the schema, decide what to store, or write the common progress queries |
| `typescript-engineering` | root | write any TypeScript (always: rules, modern APIs, DRY, don'ts) |
| `react-engineering` | client | write or review anything in `client/` (components, JSX, state, data, styling, a11y, tests) |
| `express-engineering` | server | write or review routes, controllers, services, middleware, auth, sockets or jobs |
| `database-engineering` | server | write a query, migration, transaction or Redis call |

Claude Code loads `client/` and `server/` skills when it starts in that folder, or the first time it reads a file there (run `/add-dir client` or `/add-dir server` to load them sooner).

## Stack

- **client/**: React 19, Vite 8, TanStack Router (file routes), TanStack Query 5, Tailwind CSS 4, TypeScript (strict). Import alias `#/*` → `client/src/*`.
- **server/**: Node.js, Express 5, Drizzle ORM (`postgres` driver), zod 4, TypeScript (strict). Import alias `@/*` → `server/src/*`.
- **Data**: PostgreSQL 16.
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
pnpm db:setup                    # apply migrations, then seed (db:migrate and db:seed run one of them)
pnpm db:admin <email>            # make someone an app admin (--remove undoes it)
pnpm test:api                    # call every endpoint against a throwaway database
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
