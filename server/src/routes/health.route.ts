import { Router } from 'express'
import { handle } from '@/middlewares/handle'
import { testDbConnection } from '@/db'

export const healthRoutes = Router().get(
  '/',
  handle({}, async () => {
    await testDbConnection()
    return { status: 'active' }
  })
)
