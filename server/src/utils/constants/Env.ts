import { config } from 'dotenv'
import { z } from 'zod'

config({ quiet: true })

const origins = z
  .string()
  .transform((list) => list.split(',').map((origin) => origin.trim().replace(/\/$/, '')))
  .pipe(z.array(z.url()).min(1))

/** An unset line in .env ("KEY=") counts as missing. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional())

/** Drops Prisma's "?schema=" parameter, which Postgres itself rejects. */
const databaseUrl = z.url().transform((value) => {
  const url = new URL(value)
  url.searchParams.delete('schema')
  return url.toString()
})

const envSchema = z
  .object({
    PORT: z.coerce.number().int().min(0).max(65_535).default(8080),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    DATABASE_URL: databaseUrl,
    /** Canonical web app URL; sign-in redirects and printed invite links use this. */
    FRONTEND_URL: z.url().transform((value) => value.trim().replace(/\/$/, '')),
    /** Web app origins allowed to call the API (comma separated). */
    CLIENT_ORIGINS: origins,
    JWT_SECRET: z.string().min(32, 'use at least 32 characters'),
    GOOGLE_CLIENT_ID: z.string().endsWith('.apps.googleusercontent.com'),
    GOOGLE_CLIENT_SECRET: z.string().min(1),
    /** Must match an "Authorized redirect URI" in Google Cloud exactly. */
    GOOGLE_REDIRECT_URI: z.url(),
    /** The endpoint test script points this at a stand-in for Google. */
    GOOGLE_TEST_URL: optional(z.url()),
    /** Email that `db:seed` issues a standalone app-admin invite link for. */
    SEED_ADMIN_EMAIL: optional(z.email()),
    /** Seeded into the first class as its moderator. */
    SEED_MODERATOR_EMAIL: optional(z.email()),
  })
  .refine((env) => !env.GOOGLE_TEST_URL || env.NODE_ENV === 'test', {
    path: ['GOOGLE_TEST_URL'],
    message: 'only allowed when NODE_ENV=test',
  })

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`)
}

export const Env = Object.freeze(parsed.data)
export const isProduction = Env.NODE_ENV === 'production'
export const allowedOrigins = Object.freeze([...new Set([new URL(Env.FRONTEND_URL).origin, ...Env.CLIENT_ORIGINS])])
