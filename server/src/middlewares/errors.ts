import type { ErrorRequestHandler, RequestHandler } from 'express'
import { z } from 'zod'
import { apiResponse } from '@/utils/api.helpers'
import { AppError, BadRequestError, ConflictError, NotFoundError } from '@/utils/errors'
import { logger } from '@/utils/logger'

export const notFound: RequestHandler = () => {
  throw new NotFoundError('Route')
}

const postgresCode = (error: unknown): string | undefined => {
  const source = error instanceof Error && error.cause ? error.cause : error
  return typeof source === 'object' && source !== null && 'code' in source && typeof source.code === 'string'
    ? source.code
    : undefined
}

const asAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error
  switch (postgresCode(error)) {
    case '23505':
      return new ConflictError('That already exists', 'DUPLICATE')
    case '23503':
      return new ConflictError('Something else still depends on this', 'IN_USE')
    case '23514':
      return new BadRequestError('That value isn’t allowed')
  }
  // Errors Express and its body parser raise for bad requests (bad JSON, too large).
  if (error instanceof Error && 'status' in error && typeof error.status === 'number' && error.status < 500) {
    return new AppError('The request couldn’t be read', error.status, 'BAD_REQUEST')
  }
  return new AppError('Something went wrong on our side', 500, 'INTERNAL')
}

export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, _next) => {
  if (error instanceof z.ZodError) {
    res.status(400).json({
      ...apiResponse(false, error.issues[0]?.message ?? 'Check the highlighted fields', z.flattenError(error).fieldErrors),
      code: 'VALIDATION',
    })
    return
  }
  const known = asAppError(error)
  if (known.status >= 500) logger.error(`${req.method} ${req.path} failed`, error)
  res.status(known.status).json({ ...apiResponse(false, known.message), code: known.code })
}
