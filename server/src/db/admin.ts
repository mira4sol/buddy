import { eq } from 'drizzle-orm'
import { closeDbConnection, db } from '@/db'
import { users } from '@/db/schema'
import { logger } from '@/utils/logger'

// npm run db:admin -- name@miva.edu.ng [--remove]
// App admins can only be made here, by someone with access to the server.
const run = async () => {
  const email = process.argv.at(2)
  if (!email) throw new Error('Usage: npm run db:admin -- <email> [--remove]')
  const isAdmin = !process.argv.includes('--remove')
  const [user] = await db.update(users).set({ isAdmin }).where(eq(users.email, email)).returning({ id: users.id })
  if (!user) throw new Error('No account has that email yet. They need to sign in (or be seeded) first.')
  logger.info(isAdmin ? 'They are now an app admin.' : 'They are no longer an app admin.')
}

run()
  .catch((error: unknown) => {
    logger.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
  .finally(() => void closeDbConnection())
