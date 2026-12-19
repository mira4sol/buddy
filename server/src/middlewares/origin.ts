import type { RequestHandler } from 'express'
import { allowedOrigins } from '@/utils/constants/Env'
import { ForbiddenError } from '@/utils/errors'

/** Cookies ride along on every request, so writes must come from our own web app (CSRF). */
export const checkOrigin: RequestHandler = (req, _res, next) => {
  const { origin } = req.headers
  const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  if (!safe && origin && !allowedOrigins.includes(origin)) {
    throw new ForbiddenError('Requests from this site aren’t allowed', 'BAD_ORIGIN')
  }
  next()
}
