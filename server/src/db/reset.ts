import postgres from 'postgres'
import { Env } from '@/utils/constants/Env'
import { logger } from '@/utils/logger'

/** Drops and recreates the database named in DATABASE_URL. Development/test only. */
const resetDatabase = async (): Promise<void> => {
  if (Env.NODE_ENV === 'production') {
    throw new Error('Refusing to reset database when NODE_ENV=production')
  }
  const url = new URL(Env.DATABASE_URL)
  const name = decodeURIComponent(url.pathname.slice(1))
  if (!name) throw new Error('DATABASE_URL must specify a database name')
  url.pathname = '/postgres'

  const admin = postgres(url.toString(), { max: 1, onnotice: () => undefined })
  try {
    await admin`drop database if exists ${admin(name)} with (force)`
    await admin`create database ${admin(name)}`
    logger.info(`Reset database "${name}".`)
  } finally {
    await admin.end()
  }
}

resetDatabase().catch((error: unknown) => {
  logger.error('Database reset failed:', error)
  process.exit(1)
})
