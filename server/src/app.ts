import express from 'express'
import { injectMiddleware } from './middlewares'
import { errorHandler, notFound } from './middlewares/errors'
import { injectRoutes } from './routes'

/** Builds the app without listening, so scripts and tests can run it on any port. */
export const createApp = () => {
  const app = express()
  injectMiddleware(app)
  injectRoutes(app)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
