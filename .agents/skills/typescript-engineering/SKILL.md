---
name: typescript-engineering
description: Production TypeScript rules for Quad (client and server) - arrow functions, strict typing, DRY, error handling, validation, async, modern non-deprecated APIs for Node, Express 5, zod 4, Drizzle, React 19 and TanStack Router, plus a list of don'ts. Read before writing or reviewing any TypeScript.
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

- Services throw typed errors; one middleware maps them to status codes and `apiResponse(false, message)`:
  ```ts
  export class AppError extends Error {
    constructor(message: string, readonly status = 500, readonly code = 'INTERNAL') { super(message) }
  }
  export class NotFoundError extends AppError { constructor(what: string) { super(`${what} not found`, 404, 'NOT_FOUND') } }
  ```
- Expected cases get explicit statuses: 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict (unique violation, seat full), 429 rate limited.
- Express 5 passes rejected promises from async handlers to the error middleware. Don't wrap every handler in `try/catch` or `asyncHandler`; catch only where you add context or recover.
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

**Express 5**
- Async handlers are fine (errors propagate). `express.json()` / `express.urlencoded()` built in (no `body-parser`).
- Route syntax is path-to-regexp v8: wildcards must be named (`/*splat`), optional segments use braces (`/users{/:id}`).
- `req.query` is read-only: put parsed values in a new variable or `res.locals`, don't reassign.
- Use `res.status(code).json(body)`; `res.json(body, status)`, `res.send(status)`, `req.param()` and `app.del()` are gone.

**zod 4**
- Top-level string formats: `z.email()`, `z.uuid()`, `z.url()`, `z.iso.datetime()`, `z.ipv4()` (not `z.string().email()` etc.).
- `z.strictObject()` / `z.looseObject()` instead of `.strict()` / `.passthrough()`; `.extend()` or spread `.shape` instead of `.merge()`.
- Custom messages with `{ error: '…' }` (not `message`). Format errors with `z.flattenError(err)` / `z.treeifyError(err)` (not `.flatten()` / `.format()`).
- `z.enum([...])` for literal sets (works with `as const` arrays); no `z.nativeEnum`.

**Drizzle**
- `casing: 'snake_case'`, `$inferSelect` / `$inferInsert`, `db.transaction`, `sql` template for raw fragments, relational queries via `db.query.<table>`.
- Index/constraint callback returns an **array**: `(t) => [index().on(t.userId)]`.

**React 19**
- Components are arrow functions taking a typed props object; no `React.FC`.
- `ref` is a normal prop: no `forwardRef`. Context: render `<ThemeContext value={…}>` (not `.Provider`).
- No `defaultProps` or `propTypes` on function components: use default parameters and TypeScript.
- `createRoot` (never `ReactDOM.render`); `use()`, `useActionState`, `useOptimistic`, `useFormStatus` where they fit.
- Keys are stable ids, never array indexes for dynamic lists.
- Effects only for syncing with outside systems (sockets, media). Derive values during render instead of `useEffect` + `setState`.

**TanStack Router / Query**
- File routes via `createFileRoute`; validate search params with zod (`validateSearch`); typed `Link` / `useNavigate`, never string-built URLs.
- TanStack Query v5 object syntax: `useQuery({ queryKey, queryFn })`; `isPending` (not `isLoading` for first load); `gcTime` (not `cacheTime`). Query keys come from one factory per module.

**Tailwind 4**
- Utility classes in JSX; design tokens as CSS variables in `styles.css` (`@theme`). No inline `style` for static styling, no one-off CSS files.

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
- ❌ moment.js, `request`, `body-parser`, `express-async-handler`, lodash for things the language now does.
- ❌ `React.FC`, `forwardRef`, `defaultProps`, `propTypes`, `ReactDOM.render`, `Context.Provider`, index keys, fetching in `useEffect` (use TanStack Query).
- ❌ zod 3 style: `z.string().email()`, `.merge()`, `.strict()`, `message:`, `.flatten()`, `z.nativeEnum`.
- ❌ Queries outside services, business logic in controllers or components, `fetch` in components.
- ❌ Storing values that can be derived; adding tables, columns, dependencies or abstractions "for later".
- ❌ Swallowing errors (`catch {}`), generic 500s for expected cases, leaking internals in responses.
- ❌ `await` in loops for independent work, floating promises, network calls without timeouts.
- ❌ Copy-pasting a block a third time; editing generated files (`routeTree.gen.ts`, `drizzle/` migrations).
- ❌ Changing unrelated files, configs or data in the same change.
