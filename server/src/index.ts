import http from 'http'
import { createApp } from './app'
import { closeDbConnection, testDbConnection } from './db'
import { Env } from './utils/constants/Env'
import { logger } from './utils/logger'

const server = http.createServer(createApp())

const shutDown = (signal: string) => {
  logger.info(`${signal}: shutting down`)
  // Don't wait forever for a stuck connection.
  setTimeout(() => process.exit(1), 10_000).unref()
  server.close(() => {
    void closeDbConnection().finally(() => process.exit(0))
  })
}

const start = async () => {
  await testDbConnection()
  server.listen(Env.PORT, () => logger.info(`Quad API listening on http://localhost:${Env.PORT}`))
}

process.once('SIGTERM', shutDown)
process.once('SIGINT', shutDown)
process.on('unhandledRejection', (error) => {
  logger.error('Unhandled rejection', error)
  process.exit(1)
})

start().catch((error: unknown) => {
  logger.error('The API could not start', error)
  process.exit(1)
})
