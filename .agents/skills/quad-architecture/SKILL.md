---
name: quad-architecture
description: Quad's project tree, the layer rules for client and server, naming, import aliases, and the step-by-step checklist for adding a module, route, page or socket event. Read before creating, moving or wiring files.
---

# Quad: architecture and project tree

## Tree

```
quad/
├── AGENTS.md                  # agent entry point (CLAUDE.md links here)
├── .agents/skills/            # skills (Antigravity, Cursor, Codex); .claude/skills links here
├── client/                    # React app (Vite, TanStack Router, Tailwind 4)
│   ├── .agents/skills/        # frontend-only skills (react-engineering); .claude/skills links here
│   └── src/
│       ├── routes/            # TanStack file routes ONLY: thin, render a page; routeTree.gen.ts is generated
│       ├── pages/             # one folder per screen (home/, courses/, course/, admin/, class/, join/, campus/, school/, department/, library/, ranks/, stars/, feed/, me/): <Screen>Page picks <Screen>Desktop or <Screen>Mobile; screen-only parts live beside them
│       ├── components/        # shared UI: ui/ = base elements (Button, Card, Avatar, AvatarStack, ProgressBar, ProgressRing, Pill, Tag, Eyebrow, Stars …); layout/ = AppShell, Sidebar, BottomNav, ToastHost; invites/ = sign-up link form and list (admin and class consoles)
│       ├── contexts/          # AuthContext, SocketContext
│       ├── services/          # API calls per module: lms.service.ts, ranks.service.ts …
│       ├── hooks/             # TanStack Query hooks per module, useSocket, usePushToTalk
│       ├── store/             # Zustand stores (use<Thing>Store.ts): live and session state, toasts
│       ├── lib/               # api client, socket client, formatters, date helpers
│       ├── types/             # client-only types (API types come from shared/)
│       ├── main.tsx  router.tsx  styles.css
├── server/
│   ├── .agents/skills/        # backend-only skills (express-engineering, database-engineering); .claude/skills links here
│   ├── src/
│   │   ├── routes/            # one file per module: lms.route.ts …  (Express Router, no logic)
│   │   ├── controllers/       # request/response only: parse with zod, call service, send apiResponse
│   │   ├── services/          # business logic; the ONLY layer that uses db/ and Redis
│   │   ├── middlewares/       # auth, validate, rateLimit, errorHandler, notFound
│   │   ├── db/                # schema.ts (Drizzle), index.ts (client), migrate.ts
│   │   ├── jobs/              # BullMQ worker + scheduled jobs (worker.ts entry)
│   │   ├── events/            # event names, publish helper, consumers per module
│   │   ├── realtime/          # Socket.IO gateway, room helpers, socket auth
│   │   ├── utils/             # api.helpers.ts, dto/ (zod schemas), constants/ (Env.ts), generate.ts
│   │   ├── types/             # server-only types, express.d.ts augmentation
│   │   ├── middlewares.ts     # registers global middleware in a safe order
│   │   ├── routes.ts          # mounts every module router under /api/v1
│   │   └── index.ts           # creates HTTP server + Socket.IO, starts listening
│   ├── drizzle/               # generated migrations (never hand-edit)
│   └── drizzle.config.ts
└── shared/                    # (when added) zod schemas + inferred types + socket event types used by both sides
```

Use existing folders. Create a new folder only when nothing above fits, and add it to this tree in the same change.

## Server layers

```
request → middlewares (auth, validate) → routes/<m>.route.ts → controllers/<m>.controller.ts → services/<m>.service.ts → db / redis
```

| Layer | Does | Never |
| --- | --- | --- |
| route | path + middleware + controller binding | logic, db calls |
| controller | read validated input, call one service function, map result to `apiResponse` and status | queries, business rules |
| service | business rules, transactions, queuing events | touch `req`/`res` |
| db (Drizzle) | schema and typed queries | be imported outside services, jobs, events |

Express 5 forwards rejected promises from async handlers to the error middleware: throw typed errors from services and let `middlewares/errorHandler.ts` map them to status codes. No `try/catch` just to re-throw.

## Client layers

```
routes/<path>.tsx → pages/<screen>/<Screen>Page.tsx → components/ + hooks/<module> → services/<module>.service.ts → lib/api
```

- Routes stay thin: `createFileRoute('/ranks')({ component: RanksPage })`, plus loaders/search-param validation.
- Server data lives in TanStack Query (hooks/). Live socket data lives in store/. Never copy server data into a store.
- Components are presentational; data fetching happens in pages or hooks.
- Desktop (Tailwind `lg`, 1024px+) uses the sidebar layout; below that the mobile layout with a bottom tab bar. `useIsDesktop()` picks one, so only one layout mounts.
- Until the API exists, screens read sample data from `lib/sample-data.ts`; design images live in `public/img/`.

## Naming

| Thing | Pattern | Example |
| --- | --- | --- |
| server files | `<module>.<layer>.ts` | `lms.service.ts`, `lms.controller.ts`, `lms.route.ts`, `lms.dto.ts` |
| client components | PascalCase file + named export | `UpNextCard.tsx` → `export const UpNextCard` |
| hooks | `use<Thing>.ts` | `useCurrentWeek.ts` |
| DB tables / columns | snake_case, plural tables | `lms_progress.completed_at` |
| TS identifiers | camelCase values, PascalCase types | `currentWeek`, `CourseProgress` |
| socket events | `<area>:<event>` | `presence:counts`, `voice:clip_created` |
| domain events | `<module>.<past_tense>` | `lms.item_completed` |

Imports: `@/…` on the server, `#/…` on the client. No deep relative paths (`../../../`).

## Realtime and events (summary)

- One Socket.IO gateway (`realtime/`) with the Redis adapter. Services publish to rooms through a helper; they never hold sockets.
- Domain events are queued **after** the database commit (BullMQ). Consumers in `events/` must be idempotent (unique keys on `rewards`, `posts.source_id`).
- Full event and room list: `quad-system-design`.

## Checklist: add a server module or endpoint

1. Write the zod schemas in `utils/dto/<m>.dto.ts` (or `shared/` once it exists); infer types from them.
2. Add tables/columns in `db/schema.ts` only if `quad-database` says it can't be derived; run `pnpm db:generate`.
3. Service: `services/<m>.service.ts`, arrow-function exports, one function per use case.
4. Controller: `controllers/<m>.controller.ts`, validate → call service → `apiResponse`.
5. Route: `routes/<m>.route.ts`; mount it in `routes.ts` under `/api/v1/<m>`.
6. If it changes live data, publish to the right socket room and/or queue a domain event.
7. Add a targeted test or manual steps.

## Checklist: add a client screen or feature

1. Service functions in `services/<m>.service.ts` using the shared types.
2. Query/mutation hooks in `hooks/<m>/`.
3. Page in `pages/<screen>/`, composed of `components/`.
4. Route file in `routes/`; run `pnpm generate-routes` if the plugin isn't running.
5. Loading, empty and error states for every async view.
