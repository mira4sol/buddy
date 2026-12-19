import path from 'path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { Env } from '@/utils/constants/Env'
import { logger } from '@/utils/logger'

/** Creates the database named in DATABASE_URL when it isn't there yet. */
const ensureDatabase = async (): Promise<void> => {
  const url = new URL(Env.DATABASE_URL)
  const name = decodeURIComponent(url.pathname.slice(1))
  url.pathname = '/postgres'
  const admin = postgres(url.toString(), { max: 1 })
  try {
    const [found] = await admin`select 1 from pg_database where datname = ${name}`
    if (!found) {
      await admin`create database ${admin(name)}`
      logger.info(`Created database "${name}".`)
    }
  } finally {
    await admin.end()
  }
}

const runMigrations = async (): Promise<void> => {
  if (Env.NODE_ENV !== 'production') await ensureDatabase()
  const client = postgres(Env.DATABASE_URL, { max: 1, onnotice: () => undefined })
  try {
    await migrate(drizzle(client), { migrationsFolder: path.resolve(__dirname, '../../drizzle') })
    logger.info('Migrations applied.')
  } finally {
    await client.end()
  }
}

runMigrations().catch((error: unknown) => {
  logger.error('Migration failed:', error)
  process.exit(1)
})
