---
name: quad-architecture
description: Quad's project tree, the layer rules for client and server, naming, import aliases, and the step-by-step checklist for adding a module, route or page. Read before creating, moving or wiring files.
---

# Quad: architecture and project tree

## Tree

```
quad/
├── AGENTS.md                  # agent entry point (CLAUDE.md links here)
├── .agents/skills/            # skills (Antigravity, Cursor, Codex); .claude/skills links here
├── client/                    # React app (Vite, TanStack Router + Query, Tailwind 4)
│   ├── .agents/skills/        # frontend-only skills (react-engineering)
│   ├── vite.config.ts         # proxies /api to the server, so the session cookie is first-party
│   └── src/
│       ├── routes/            # TanStack file routes ONLY: thin; routeTree.gen.ts is generated
│       │                      #   login, setup, join.$token are public; _app.* is everything behind sign-in
│       ├── pages/             # one folder per screen (auth/, home/, courses/, course/, ranks/, stars/, feed/, me/, class/, admin/); screen-only parts live beside the page
│       ├── components/        # shared UI: ui/ = base elements; layout/ = AppShell, Sidebar, BottomNav, loaders, error and message screens; invites/ = sign-up link form and list
│       ├── services/          # one API call per function, per module: me, study, ranks, feed, classes, admin, auth
│       ├── hooks/             # <module>/queries.ts = query keys + queryOptions; shared hooks (useAction, useToday …)
│       ├── store/             # Zustand, UI state only: toasts, PDF viewer, the class an admin opened
│       ├── lib/               # api client, query client, route guards, formatters
│       ├── types/             # api.ts = what the API returns; ui.ts
│       └── main.tsx  router.tsx  styles.css
└── server/
    ├── .agents/skills/        # backend-only skills (express-engineering, database-engineering)
    ├── src/
    │   ├── routes/            # <m>.route.ts: auth, me, feed, classes, admin, health (Express Router, no logic)
    │   ├── controllers/       # <m>.controller.ts: read validated input, call a service, send apiResponse
    │   ├── services/          # business logic; the ONLY layer that uses db/
    │   ├── middlewares/       # auth (requireAuth and class roles), origin check, async handler, errors
    │   ├── db/                # schema.ts, index.ts, migrate.ts, admin.ts, seed/
    │   ├── utils/             # dto/ (zod schemas), constants/ (Env.ts, game.ts), errors, cookies, day (Lagos)
    │   ├── app.ts             # builds the Express app; middlewares.ts and routes.ts plug into it
    │   └── index.ts           # starts listening
    ├── drizzle/               # generated migrations
    └── scripts/               # test-api.ts (calls every endpoint), fake-google.ts
```

Use existing folders. Create a new folder only when nothing above fits, and add it to this tree in the same change.

## Server layers

```
request → middlewares (auth, class role) → routes/<m>.route.ts → controllers/<m>.controller.ts → services/<m>.service.ts → db
```

| Layer | Does | Never |
| --- | --- | --- |
| route | path + middleware + controller binding | logic, db calls |
| controller | read validated input, call one service function, map result to `apiResponse` and status | queries, business rules |
| service | business rules, transactions | touch `req`/`res` |
| db (Drizzle) | schema and typed queries | be imported outside services and `src/db` |

Express 5 forwards rejected promises from async handlers to the error middleware: throw typed errors from services and let `middlewares/errors.ts` map them to status codes. No `try/catch` just to re-throw.

## Client layers

```
routes/<path>.tsx → pages/<screen>/<Screen>Page.tsx → components/ + hooks/<module> → services/<module>.service.ts → lib/api
```

- Routes stay thin: `createFileRoute('/ranks')({ component: RanksPage })`, plus loaders/search-param validation.
- Server data lives in TanStack Query (hooks/). Never copy it into a store. Change it through `useAction` (runs, toasts, refreshes) unless it needs an optimistic update (`useToggleItem`).
- `_app.tsx` guards every signed-in route: no session → `/login`, setup not done → `/setup`. `_app.admin.tsx` and `_app.class.tsx` guard the consoles. The API enforces the same rules itself.
- Components are presentational; data fetching happens in pages or hooks.
- Desktop (Tailwind `lg`, 1024px+) uses the sidebar layout; below that the mobile layout with a bottom tab bar. `useIsDesktop()` picks one, so only one layout mounts.
- Loading: `PageSkeleton` while a route loads, `Skeleton` for parts, `Spinner` in buttons. Errors: `RouteError` with a retry. Empty lists: `EmptyState`.
- No sample data anywhere: if the API lacks something, add it there.

## Naming

| Thing | Pattern | Example |
| --- | --- | --- |
| server files | `<module>.<layer>.ts` | `feed.service.ts`, `feed.controller.ts`, `feed.route.ts`, `social.dto.ts` |
| client components | PascalCase file + named export | `ThisWeekCard.tsx` → `export const ThisWeekCard` |
| hooks | `use<Thing>.ts` | `useTerm.ts` |
| DB tables / columns | snake_case, plural tables | `item_ticks.completed_at` |
| TS identifiers | camelCase values, PascalCase types | `currentWeek`, `CourseSummary` |
| error codes | SCREAMING_SNAKE | `INVITE_REQUIRED` |

Imports: `@/…` on the server, `#/…` on the client. No deep relative paths (`../../../`).

## Checklist: add a server module or endpoint

1. Write the zod schemas in `utils/dto/`; infer types from them.
2. Add tables/columns in `db/schema.ts` only if `quad-database` says it can't be derived; run `npm run db:generate`.
3. Service: `services/<m>.service.ts`, arrow-function exports, one function per use case.
4. Controller: `controllers/<m>.controller.ts`, validate → call service → `apiResponse`.
5. Route: `routes/<m>.route.ts`; mount it in `routes.ts`.
6. Call it in `scripts/test-api.ts`: the run fails while any route is untested. `npm run test:api` must pass.

## Checklist: add a client screen or feature

1. The response type in `types/api.ts` and the call in `services/<m>.service.ts`.
2. The query in `hooks/<m>/queries.ts`.
3. Page in `pages/<screen>/`, composed of `components/`.
4. Route file in `routes/`; run `npx tsr generate` if the plugin isn't running.
5. Loading, empty and error states for every async view.
