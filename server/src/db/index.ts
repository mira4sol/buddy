import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { Env } from '@/utils/constants/Env'
import * as schema from './schema'

if (!Env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set')
}

export const client = postgres(Env.DATABASE_URL, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
})

export const db = drizzle(client, { schema })

export type Database = typeof db

export const testDbConnection = async (): Promise<void> => {
  await client`SELECT 1`
}

export const closeDbConnection = async (): Promise<void> => {
  await client.end()
}
