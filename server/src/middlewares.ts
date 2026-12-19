import compression from 'compression'
import cors from 'cors'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import morgan from 'morgan'
import { checkOrigin } from './middlewares/origin'
import { Env, allowedOrigins } from './utils/constants/Env'

// The path without its query string: the Google callback carries a one-time code there.
morgan.token('path', (req) => (req as express.Request).originalUrl.split('?')[0])

export const injectMiddleware = (app: express.Express) => {
  app.disable('x-powered-by')
  // One proxy (the host's) in front. Never `true`, which lets clients fake their IP.
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: [...allowedOrigins], credentials: true, maxAge: 86_400 }))
  if (Env.NODE_ENV !== 'test') app.use(morgan(':method :path :status :res[content-length] - :response-time ms'))
  app.use(compression())
  app.use(express.json({ limit: '100kb' }))
  app.use(checkOrigin)
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: 600,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { success: false, message: 'Too many requests. Try again in a minute.', code: 'RATE_LIMITED' },
    })
  )
}
