---
name: database-engineering
description: How to work with PostgreSQL, Drizzle and Redis in Quad's server - schema definition, migrations workflow, typed queries, transactions and locking, idempotent writes, pagination, indexes, N+1, time and date handling, Redis key and command rules, and testing. Read before writing a query, migration or Redis call. The schema itself (what tables exist) is in quad-database.
---

# Database engineering (server/)

`quad-database` (root skill) says **what** is stored and why. This skill says **how** to work with it. Database access happens only in services, jobs and event consumers.

## 1. Schema in Drizzle

- `src/db/schema.ts` is the source of truth (split into `src/db/schema/<module>.ts` + an `index.ts` barrel once it grows). Keep the table list and rules in `quad-database` in step.
- Use `casing: 'snake_case'` in both `drizzle()` (`db/index.ts`) and `defineConfig` (`drizzle.config.ts`), so TS fields are camelCase and columns snake_case without naming each column twice.
- Column choices:
  - ids: `uuid().primaryKey().defaultRandom()`
  - times: `timestamp({ withTimezone: true }).notNull().defaultNow()` (UTC `timestamptz`)
  - calendar days (`starts_on`, `expires_on`, `day`): `date({ mode: 'string' })` so a day never shifts across time zones
  - money-like counters: `integer()`; use `bigint({ mode: 'number' })` only when values can exceed 2³¹
  - enums: one `pgEnum` per set, reused; derive the TS union from `enumValues`
- Constraints live in the schema, not only in code: `notNull`, `unique`, `check`, foreign keys with explicit `onDelete`. Index/constraint callbacks return an **array**:
  ```ts
  export const itemTicks = pgTable(
    'item_ticks',
    {
      userId: uuid().notNull().references(() => users.id, { onDelete: 'cascade' }),
      itemId: uuid().notNull().references(() => weekItems.id, { onDelete: 'cascade' }),
      completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index().on(t.itemId)],
  )
  ```
- Row types come from the schema: `type User = typeof users.$inferSelect`, `type NewUser = typeof users.$inferInsert`. API shapes come from zod. Never hand-write a third copy.
- Define `relations()` for tables you read together so `db.query.<table>.findMany({ with: … })` works.

## 2. Migrations

1. Edit the schema.
2. `npm run db:generate` → read the generated SQL in `drizzle/` before committing (renames can come out as drop + add).
3. `npm run db:migrate` locally; CI runs migrations before deploy.
- Never edit a migration that has been applied anywhere; add a new one.
- `pnpm db:reset` drops and recreates the local database (`NODE_ENV !== 'production'` only); pair with `pnpm db:setup` (`db:migrate` + `db:seed`) for a clean local rebuild.
- `pnpm db:push` is for throwaway local databases only — never staging or production.
- Destructive changes go in two steps: stop using the column (deploy), then drop it (next migration).
- Big tables: create indexes `CONCURRENTLY` in a hand-written migration; backfill in batches.

## 3. Queries

- Use the query builder or relational queries; raw fragments only through the `sql` template (parameters are bound). Never concatenate SQL strings.
- Select only the columns a list needs; `select()` with no fields fetches every column.
- **No N+1**: load related rows with a join, `with` in relational queries, or one `inArray` query — never a query inside a loop.
- Aggregations (progress %, XP totals) run in SQL (`count`, `sum`, `filter`), not by loading rows into JS.
- Keep reusable query fragments (e.g. "current semester", "visible posts") as small functions in the owning service; don't copy them.

## 4. Transactions and concurrency

- Multi-step writes use `db.transaction(async (tx) => { … })`. Pass `tx` to helpers; never mix `db` and `tx` inside one transaction.
- Keep transactions short: no network calls (Google, R2, Redis) inside them. Queue events **after** commit.
- Enforce multi-column invariants with Postgres `check` constraints in `schema.ts` (e.g., `universities_strict_domain` requiring `email_domain` whenever `strict_domain = true`, `academic_calendars_dates` enforcing `ends_on > starts_on`, and `invite_links_shape` separating `class` invites from email-locked single-use `admin` invites).
- Lock rows or use conditional atomic updates (`where(and(eq(...), isNull(usedAt)))`) for single-use claims like admin invites.
- Prefer constraints over "check then insert": a unique key plus `onConflictDoNothing()` / `onConflictDoUpdate()` is race-free. Ledger rows (`xp_events`) and auto posts rely on this for idempotency.
- Handle expected violations in the service or let `errorHandler` map them (`23505` → 409).

## 5. Pagination and ordering

- Keyset (cursor) pagination on a unique, indexed ordering such as `(created_at desc, id desc)`. Encode the cursor as an opaque base64 string. Never `OFFSET` on feeds or ranks.
- Always order explicitly; Postgres does not guarantee row order otherwise.

## 6. Indexes

- Every foreign key used in a `where` or join has an index (Postgres doesn't create them automatically).
- Composite index column order follows the query: equality columns first, then the sort column.
- Partial indexes for hot subsets (`where ended_at is null`, `where hidden_at is null`).
- Check plans with `explain analyze` for any query on a hot path; don't add indexes speculatively.

## 7. Time and dates

- Store instants as UTC `timestamptz`. Compute "today", week starts and streak days in `Africa/Lagos` in **one** helper module (`utils/dates.ts`) or in SQL with `at time zone 'Africa/Lagos'`.
- Pass calendar days as `YYYY-MM-DD` strings; don't round-trip them through JS `Date`.

## 8. Connections

- One `postgres` client (pool `max` sized to the instance, currently 10) created in `db/index.ts`; never create clients per request.
- Close the pool on shutdown (`closeDbConnection`). Set statement timeouts for long-running admin queries.

## 9. Redis

Not used yet. When a feature needs it:

- Document key names, types and TTLs in `quad-system-design` in the same change. Prefix every key `quad:`.
- Every key either has a TTL or is pruned by a job. No unbounded keys.
- Never `KEYS` in production; use `SCAN`. Batch related commands with `multi()` / pipelines.
- Redis holds live or recomputable data only. If losing it would lose truth, it belongs in Postgres.
- Leaderboards: `ZINCRBY` to update, `ZREVRANGE … WITHSCORES` for a page, `ZREVRANK` for "my rank".

## 10. Testing

- Tests run against a real Postgres (Docker) with migrations applied; truncate tables between test files. Don't mock Drizzle.
- Test the constraints too: double tick returns one row, duplicate XP is ignored.

## 11. Don'ts

- ❌ Queries in controllers, routes or React-facing helpers; queries inside loops.
- ❌ String-built SQL; `select()` of every column for lists; `OFFSET` pagination on large lists.
- ❌ Check-then-insert without a unique constraint or lock; network calls inside transactions.
- ❌ Editing applied migrations; `db:push` against shared databases; dropping columns in the same deploy that stops using them.
- ❌ `timestamp` without time zone; JS `Date` for calendar days.
- ❌ Redis keys without TTL; `KEYS *`; storing source-of-truth data only in Redis.
- ❌ Adding tables or columns for values that can be derived (see `quad-database`).
