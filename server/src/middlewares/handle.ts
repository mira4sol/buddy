import type { Request, RequestHandler, Response } from 'express'
import type { z } from 'zod'
import { apiResponse } from '@/utils/api.helpers'

type Schemas = { body?: z.ZodType; params?: z.ZodType; query?: z.ZodType }
type Input<S extends Schemas> = { [K in keyof S]: S[K] extends z.ZodType ? z.output<S[K]> : never }

/**
 * Parses the parts of the request a route declares, runs the controller and
 * wraps what it returns. A failed parse reaches errorHandler as a 400.
 */
export const handle =
  <S extends Schemas>(
    schemas: S,
    fn: (input: Input<S>, req: Request, res: Response) => Promise<unknown>
  ): RequestHandler =>
  async (req, res) => {
    const input = Object.fromEntries(
      Object.entries(schemas).map(([part, schema]) => [part, schema.parse(req[part as keyof Schemas] ?? {})])
    ) as Input<S>
    const data = await fn(input, req, res)
    if (!res.headersSent) res.json(apiResponse(true, 'OK', data ?? null))
  }
