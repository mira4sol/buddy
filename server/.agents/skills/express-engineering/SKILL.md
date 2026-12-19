---
name: express-engineering
description: Production Express 5 + TypeScript practices for Quad's server - app bootstrap, middleware order, routing and validation, controllers and services, error mapping, auth, responses, env, logging, security, Socket.IO handlers, BullMQ jobs, performance, testing and don'ts. Read before writing or reviewing anything in server/ that is not schema or query design.
---

# Express engineering (server/)

Stack: Node.js 22+, Express 5, TypeScript (strict), zod 4, Drizzle (`postgres` driver), Redis, BullMQ, Socket.IO. General TypeScript rules live in the root `typescript-engineering` skill; layer rules and folders in `quad-architecture`; database practice in `database-engineering`. This skill covers server-specific practice only.

## 1. Bootstrap

- `src/app.ts` builds and returns the Express app (no `listen`) so tests can import it. `src/index.ts` creates the HTTP server, attaches Socket.IO, listens, and handles shutdown.
  ```ts
  // app.ts
  export const createApp = () => {
    const app = express()
    injectMiddleware(app)
    injectRoutes(app)
    app.use(notFound)
    app.use(errorHandler) // always last
    return app
  }
  ```
- Graceful shutdown on `SIGTERM`/`SIGINT`: stop accepting connections (`server.close`), close Socket.IO, close the BullMQ worker/queues, `closeDbConnection()`, quit Redis, then exit. Force-exit after a timeout (e.g. 10 s).
- Crash on `unhandledRejection` / `uncaughtException` after logging; let the process manager restart. Don't keep running in an unknown state.

## 2. Middleware order (`middlewares.ts`)

1. `app.disable('x-powered-by')`; `app.set('trust proxy', 1)` (number of proxy hops, never `true` — it lets clients spoof IPs and breaks rate limiting).
2. `helmet()`.
3. `cors({ origin: Env.CLIENT_ORIGIN, credentials: true })` — an allowlist, never `'*'` with credentials.
4. Request id (from `x-request-id` or generated) + `pino-http` logger (replaces morgan).
5. `compression()`.
6. `express.json({ limit: '100kb' })` and `express.urlencoded({ extended: false })` — small limits; uploads use a dedicated route.
7. Global rate limiter (Redis store) for auth routes; per-route limiters where needed.
8. Routes (`routes.ts`), then `notFound`, then `errorHandler`.

## 3. Routing and validation

- One router per module in `routes/<m>.route.ts`, mounted in `routes.ts` under `/api/v1/<m>`. Routes only bind path + middleware + controller.
- Express 5 paths use path-to-regexp v8: named wildcards (`/*splat`), optional segments in braces (`/files{/:name}`). No regex strings.
- Validate **body, params and query** with zod before the controller. `req.query` is a read-only getter in Express 5, so store parsed input instead of reassigning. One generic helper keeps this DRY and typed:
  ```ts
  type Schemas = { body?: z.ZodType; params?: z.ZodType; query?: z.ZodType }
  type Input<S extends Schemas> = { [K in keyof S]: S[K] extends z.ZodType ? z.infer<S[K]> : never }

  export const handle =
    <S extends Schemas>(schemas: S, fn: (input: Input<S>, req: Request, res: Response) => Promise<unknown>): RequestHandler =>
    async (req, res) => {
      const input = Object.fromEntries(
        Object.entries(schemas).map(([key, schema]) => [key, schema.parse(req[key as keyof Schemas])]),
      ) as Input<S>
      const data = await fn(input, req, res)
      if (!res.headersSent) res.json(apiResponse(true, 'OK', data))
    }
  ```
  A `ZodError` thrown here becomes a 400 in `errorHandler`. Async errors reach `errorHandler` automatically in Express 5 — no `try/catch` wrappers, no `express-async-handler`.

## 4. Controllers and services

- **Controller**: take validated input + `req.user`, call **one** service function, return data (or set a status like 201). No queries, no business rules, no `try/catch` unless it adds context.
- **Service**: business rules, authorization on ownership ("is this user seated at this table?"), transactions, queuing events after commit. Services take plain typed arguments — never `req`/`res` — and return plain data or throw `AppError`s.
- Services are plain modules of arrow functions. Pass collaborators explicitly when a test needs to swap them; don't build DI containers.
- One function per use case (`sitAtTable`, `completeItem`), named for the action.

## 5. Errors

- One hierarchy in `utils/errors.ts` (classes are allowed only for errors):
  ```ts
  export class AppError extends Error {
    constructor(message: string, readonly status = 500, readonly code = 'INTERNAL', options?: ErrorOptions) {
      super(message, options)
    }
  }
  export class BadRequestError extends AppError { constructor(m = 'Bad request', code = 'BAD_REQUEST') { super(m, 400, code) } }
  export class UnauthorizedError extends AppError { constructor(m = 'Sign in required') { super(m, 401, 'UNAUTHENTICATED') } }
  export class ForbiddenError extends AppError { constructor(m = 'Not allowed', code = 'FORBIDDEN') { super(m, 403, code) } }
  export class NotFoundError extends AppError { constructor(what: string) { super(`${what} not found`, 404, 'NOT_FOUND') } }
  export class ConflictError extends AppError { constructor(m: string, code = 'CONFLICT') { super(m, 409, code) } }
  ```
- `errorHandler` maps, in order: `AppError` → its status/code; `ZodError` → 400 with `z.flattenError(err)` field errors; Postgres errors (via `err.cause?.code` on Drizzle query errors) → `23505` unique violation 409, `23503` foreign key 409, `23514` check 400; anything else → 500 with a generic message. Log 5xx with the request id; never send stack traces or SQL.
- Domain codes the client relies on stay stable: `DOMAIN_NOT_ALLOWED`, `NOT_MIVA_ACCOUNT`, `EMAIL_UNVERIFIED`, `INVITE_REQUIRED`, `INVITE_INVALID`, `INVITE_EMAIL_MISMATCH`, `ACCOUNT_MISMATCH`, `NUDGE_LIMIT`.

## 6. Responses

- Always `apiResponse(success, message, data?)` from `utils/api.helpers.ts`; set the status with `res.status()`.
- Status codes: 200 read/update, 201 created, 204 no content, 400/401/403/404/409/422/429 as meant, 500 only for real faults. Never 200 with `success: false`.
- Lists: `{ items, nextCursor }` with keyset cursors; cap `limit` (default 20, max 100).
- Dates as ISO strings in UTC; the client formats them for Africa/Lagos.

## 7. Auth

- One httpOnly, SameSite=Lax cookie holds a 30-week JWT (`jose`) that names a `sessions` row. `requireAuth` verifies it and loads the session, user and class role into `req` (typed in `types/express.d.ts`). There is no refresh token.
- Role checks are middlewares (`middlewares/auth.ts`): class roles for `/classes/:classId`, the admin flag for `/admin`. Ownership checks belong in services.
- Google sign-in rules (university-scoped `strict_domain` + `email_domain` check, class vs email-locked single-use admin invites) are in `quad-system-design`; verify Google identity in `services/google.service.ts` and enforce domain + invite policy in `services/auth.service.ts`.

## 8. Env and config

- `utils/constants/Env.ts` parses `process.env` with a zod schema once at startup and exports a typed, frozen object. Missing or invalid values crash the boot with a clear message.
- No `process.env.X` anywhere else. Business constants (seats, team size, XP per item) live in `utils/constants/`, not in env.

## 9. Logging

- `pino` with `pino-http`; JSON in production, pretty in dev. Every log line carries the request id; add `userId` when known.
- Redact `authorization`, `cookie`, `set-cookie`, tokens and passwords. Never log request bodies of auth routes.
- Levels: `error` for failures needing action, `warn` for handled oddities, `info` for lifecycle, `debug` for development. No `console.log` in committed code.

## 10. Security checklist

- Validate all input; parameterized queries only; output is JSON (no HTML rendering of user content).
- helmet, CORS allowlist, small body limits, rate limits on auth, uploads, nudges and writes.
- Uploads (voice clips): stream to memory with hard limits (2 MB, one file, audio MIME allowlist), check the duration server-side, store in R2 under a random key, serve via short-lived signed URLs. Never trust the client's filename or MIME type alone.
- Avoid regexes on untrusted input that can backtrack catastrophically; prefer zod formats.
- Secrets only from `Env`; dependencies kept current (`pnpm audit` in CI).

## 11. Socket.IO handlers

Not used yet; these rules apply once a feature needs live updates.

- Authenticate in `io.use` (verify the access token from the handshake) and attach the user to `socket.data`.
- Every client event payload is parsed with zod; invalid payloads are dropped (with an ack error if the event uses acks).
- Room joins are decided by the server from the user's data (team, department, open session); never join a room name sent by the client.
- Handlers stay thin and call the same services as HTTP. Emit through one typed `emitToRoom(room, event, payload)` helper using the shared event map.
- Throttle broadcasts (presence ≤ every 5 s per room).

## 12. Jobs and events (BullMQ)

Not used yet; these rules apply once a feature needs background work.

- Queue domain events **after** the transaction commits. Give each job a deterministic `jobId` (e.g. `lms.item_completed:<userId>:<itemId>`) so duplicates are dropped.
- Consumers are idempotent (unique keys in the DB), retry with exponential backoff, and set `removeOnComplete` / `removeOnFail` limits.
- Recurring jobs use job schedulers (`queue.upsertJobScheduler`) with `tz: 'Africa/Lagos'`; each must be safe to run twice.
- The worker is its own process (`jobs/worker.ts`); never run heavy work in the request path.

## 13. Performance

- No synchronous fs/crypto in request handlers. Independent awaits run with `Promise.all`.
- Outbound calls (Google, R2, speech-to-text) have timeouts (`AbortSignal.timeout`) and retries only when safe.
- Cache hot reads in Redis with a TTL (reference data 10 min, home 15 s); invalidate on write.
- Watch p95 latency per route; anything over ~200 ms gets a look (usually a missing index or an N+1).

## 14. Testing

- Vitest + Supertest against `createApp()`; real Postgres and Redis in Docker; reset data per test file.
- Test services for rules (seat limit, daily XP cap, invite expiry) and routes for status codes, validation errors and auth.
- Every bug fix adds a failing test first.

## 15. Don'ts

- ❌ `app.listen` in `app.ts`; business logic in routes or controllers; `req`/`res` inside services.
- ❌ `try/catch` around every handler, `express-async-handler`, `body-parser`, morgan (use pino-http).
- ❌ Reassigning `req.query`; unnamed `*` wildcards; `res.json(obj, status)`, `res.send(status)`, `req.param()`.
- ❌ `trust proxy: true`; `cors({ origin: '*' })` with credentials; 10 MB JSON limits.
- ❌ `process.env` outside `Env.ts`; logging tokens, cookies or auth bodies; `console.log`.
- ❌ 200 responses for errors; leaking stack traces, SQL or internal ids of other users.
- ❌ Joining socket rooms named by the client; unvalidated socket payloads.
- ❌ Queuing events before commit; non-idempotent consumers; jobs that break when run twice.
