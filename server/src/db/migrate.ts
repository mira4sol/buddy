import path from 'path'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { Env } from '@/utils/constants/Env'

const runMigrations = async (): Promise<void> => {
  if (!Env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not set')
  }

  const migrationClient = postgres(Env.DATABASE_URL, { max: 1 })

  try {
    const db = drizzle(migrationClient)
    const migrationsFolder = path.resolve(__dirname, '../../drizzle')

    console.log(`Running migrations from ${migrationsFolder}...`)
    await migrate(db, { migrationsFolder })
    console.log('Migrations completed successfully.')
  } finally {
    await migrationClient.end()
  }
}

runMigrations().catch((error) => {
  console.error('Migration failed:', error)
  process.exit(1)
})
