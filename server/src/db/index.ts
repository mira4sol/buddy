import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { Env } from '@/utils/constants/Env'
import * as schema from './schema'

export const client = postgres(Env.DATABASE_URL, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 10,
})

export const db = drizzle(client, { schema, casing: 'snake_case' })

export type Database = typeof db
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Either the pool or an open transaction. */
export type Executor = Database | Transaction

export const testDbConnection = async (): Promise<void> => {
  await client`select 1`
}

export const closeDbConnection = async (): Promise<void> => {
  await client.end({ timeout: 5 })
}
