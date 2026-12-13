require('dotenv').config()
const postgres = require('postgres')

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set')
  }

  const sql = postgres(databaseUrl)

  try {
    await sql`
      TRUNCATE TABLE
        wallet_transactions,
        device_wallets,
        devices,
        wallet_addresses
      RESTART IDENTITY CASCADE
    `
    console.log('Database reset complete — all device and wallet data cleared.')
  } finally {
    await sql.end()
  }
}

main().catch((error) => {
  console.error('Database reset failed:', error)
  process.exit(1)
})
