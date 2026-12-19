---
name: typescript-engineering
description: Production TypeScript rules shared by Quad's client and server - arrow functions, strict typing, DRY, validation, error principles, async, modern non-deprecated JavaScript/Node and zod 4 APIs, naming, security, testing and don'ts. Read before writing or reviewing any TypeScript; then read client/ react-engineering or server/ express-engineering and database-engineering for stack-specific rules.
---

# TypeScript engineering rules

## 1. Functions and modules

- **Arrow functions for everything**: utilities, services, controllers, middleware, hooks, React components.
  ```ts
  export const getCurrentWeek = (startsOn: Date, today = new Date()): number => { … }
  export const UpNextCard = ({ course }: UpNextCardProps) => { … }
  ```
- Classes only for `Error` subclasses. No `function` declarations, no `this`.
- **Named exports only.** Default exports only where a tool requires them (config files). TanStack route files export `Route`.
- Define a `const` before anything that uses it at module load. In route files, declare the page component **above** `export const Route = createFileRoute(...)({ component })`, or import it from `pages/` (arrow consts are not hoisted).
- One job per function. Prefer early returns over nested `if`. If a function passes ~40 lines, split it.
- Pure helpers in `utils/` (server) or `lib/` (client); no side effects at import time except bootstrapping.

## 2. Types

- `strict: true` stays on, plus `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
- **No `any`.** Use `unknown` and narrow; `catch (error)` is `unknown`.
- **One source of truth for types:**
  - API shapes → zod schema, `type X = z.infer<typeof xSchema>`.
  - DB rows → Drizzle, `typeof table.$inferSelect` / `$inferInsert`.
  - Fixed sets → `as const` arrays/objects or `pgEnum`, then derive the union. **No TS `enum`, no `namespace`** (except `declare global` augmentation in `types/express.d.ts`).
- `import type { … }` for type-only imports (`verbatimModuleSyntax` is on in the client).
- Use `satisfies` to check a value against a type without widening; `readonly` and `as const` for data that must not change.
- Model states with discriminated unions; end every `switch` on them with an exhaustive `never` check.
- No non-null `!` except on values the platform guarantees (e.g. the `#app` root element). No `as` casts to silence errors; fix the type or validate.
- `interface` for object shapes that are extended; `type` for unions, mapped and inferred types.

## 3. DRY (don't repeat yourself)

Before writing anything new, search for it. Each of these exists **once**:

| Fact | Lives in |
| --- | --- |
| API request/response shapes | zod schemas (`server/src/utils/dto/` → `shared/` when added) |
| DB shapes | `server/src/db/schema.ts` |
| Env vars | `server/src/utils/constants/Env.ts` (zod-validated) |
| Constants (seat count 6, team size 7, XP per item, prize 200, timezone `Africa/Lagos`) | `server/src/utils/constants/` |
| API envelope | `apiResponse()` in `server/src/utils/api.helpers.ts` |
| HTTP errors | the `AppError` classes + `errorHandler` middleware |
| Week/date maths | one module (`utils/dates.ts` / `lib/dates.ts`) |
| Socket event names + payloads | one typed map shared by client and server |
| Client fetch logic | `lib/api.ts`; services call it, components never call `fetch` |

Three similar blocks → extract a helper. But don't abstract for a single use: duplication is cheaper than the wrong abstraction.

## 4. Validation and boundaries

- Validate **all** external input with zod: body, params, query, socket payloads, env vars, job payloads, third-party responses.
- Parse once at the edge (controller or `validate` middleware), then pass typed data inward. Services never see raw `req`.
- Fail fast at startup if env is invalid: `export const Env = envSchema.parse(process.env)`.

## 5. Errors

- Services throw typed errors; one middleware maps them to status codes and `apiResponse(false, message)`. The error classes and mapping are defined in `server/.agents/skills/express-engineering` (§5).
- Expected cases get explicit statuses: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict (unique violation, seat full), 429 rate limited.
- Catch only where you add context or recover; don't wrap every function in `try/catch`.
- Never leak stack traces or SQL errors to clients. Log them server-side with context (route, userId, requestId).
- Use `new Error(msg, { cause })` when re-throwing.

## 6. Async

- No floating promises: every promise is awaited, returned, or explicitly handled (`void` only for intentional fire-and-forget with its own `.catch`).
- Independent work runs in parallel with `Promise.all` / `Promise.allSettled`; no `await` inside loops unless order matters.
- Every outbound network call has a timeout: `fetch(url, { signal: AbortSignal.timeout(5_000) })`.
- Multi-step DB writes go in one `db.transaction`. Queue domain events **after** commit.
- Event consumers and jobs must be idempotent (rely on unique keys, not "check then insert").

## 7. Modern APIs (use these)

**Node (22+) / JavaScript**
- `node:` prefix for built-ins: `import { randomUUID } from 'node:crypto'`.
- Built-in `fetch`, `AbortSignal.timeout`, `structuredClone`, `crypto.randomUUID`.
- `Array.prototype.at`, `findLast`, `toSorted`, `toReversed`, `toSpliced`, `with`; `Object.groupBy`, `Map.groupBy`; `Object.hasOwn`; `Promise.withResolvers`; `Array.fromAsync`; `String.prototype.replaceAll`.
- Optional chaining `?.`, nullish `??` and `??=`; numeric separators (`60_000`).
- Dates: store UTC, format/compute local with `Intl.DateTimeFormat(…, { timeZone: 'Africa/Lagos' })` or `@date-fns/tz`. No moment.js.

**Stack-specific APIs** (Express 5, Drizzle, React 19, TanStack Router/Query, Tailwind 4) are covered in `client/.agents/skills/react-engineering`, `server/.agents/skills/express-engineering` and `server/.agents/skills/database-engineering`.

## 8. Naming and style

- camelCase values, PascalCase types/components, UPPER_SNAKE only for true constants, snake_case only in SQL.
- Booleans read as questions: `isOpen`, `hasTicked`, `canNudge`.
- Files: `<module>.<layer>.ts` on the server, `PascalCase.tsx` for components, `useX.ts` for hooks.
- Comments explain **why**, not what. No commented-out code; no `TODO` without an owner or issue.
- Prettier formats, ESLint has the last word. Don't disable a rule inline without a one-line reason.

## 9. Security and production readiness

- Secrets only through `Env`; never log tokens, cookies, or full request bodies.
- Authorise on the server for every request (role and ownership), even if the UI hides the action.
- Parameterised queries only (Drizzle). Escape nothing by hand.
- Rate-limit writes that can be spammed (posts, uploads, nudges, sign-in).
- Structured logs with a request id; no `console.log` in committed code (bootstrap messages excepted).
- Graceful shutdown: on `SIGTERM` stop accepting connections, close Socket.IO, drain queues, `closeDbConnection()`.
- Health check stays at `/health`.

## 10. Testing

- Vitest for units; Supertest for HTTP. Test services (business rules) first, then endpoints for status codes and validation.
- Tests use a real Postgres (Docker) and reset state per test file; don't mock the ORM.
- Every bug fix comes with a test that fails without the fix.

## 11. Don'ts

- ❌ `function` declarations, `this`, classes other than errors.
- ❌ `any`, `@ts-ignore` (use `@ts-expect-error` with a reason, rarely), unchecked `as` casts, TS `enum`, `namespace`.
- ❌ `var`, `arguments`, `==`, `substr`, `new Buffer()`, `url.parse`, `querystring`, `fs.exists`, `util.isArray`, callback-style `fs` (use `node:fs/promises`).
- ❌ moment.js, `request`, lodash for things the language now does. (React-, Express- and database-specific don'ts are in their skills.)
- ❌ zod 3 style: `z.string().email()`, `.merge()`, `.strict()`, `message:`, `.flatten()`, `z.nativeEnum`.
- ❌ Queries outside services, business logic in controllers or components, `fetch` in components.
- ❌ Storing values that can be derived; adding tables, columns, dependencies or abstractions "for later".
- ❌ Swallowing errors (`catch {}`), generic 500s for expected cases, leaking internals in responses.
- ❌ `await` in loops for independent work, floating promises, network calls without timeouts.
- ❌ Copy-pasting a block a third time; editing generated files.
- ❌ Changing unrelated files, configs or data in the same change.
