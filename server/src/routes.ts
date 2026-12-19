import { Router } from 'express'
import type { Express } from 'express'
import { requireAuth } from './middlewares/auth'
import { adminRoutes } from './routes/admin.route'
import { authRoutes } from './routes/auth.route'
import { classRoutes } from './routes/classes.route'
import { feedRoutes } from './routes/feed.route'
import { healthRoutes } from './routes/health.route'
import { meRoutes } from './routes/me.route'

export const injectRoutes = (app: Express) => {
  const api = Router()
    // Public
    .use('/health', healthRoutes)
    .use('/auth', authRoutes)
    // Signed in
    .use(requireAuth)
    .use('/posts', feedRoutes)
    .use('/classes/:classId', classRoutes)
    .use('/admin', adminRoutes)
    .use(meRoutes)
  app.use('/api/v1', api)
}
