import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as auth from '@/controllers/auth.controller'
import { requireAuth } from '@/middlewares/auth'
import { Env } from '@/utils/constants/Env'

const signInLimit = rateLimit({
  windowMs: 60_000,
  limit: Env.NODE_ENV === 'test' ? 1_000 : 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many sign-in attempts. Try again in a minute.', code: 'RATE_LIMITED' },
})

export const authRoutes = Router()
  .get('/google', signInLimit, auth.google)
  .get('/google/callback', signInLimit, auth.googleCallback)
  .get('/invites/:token', auth.invitePreview)
  .post('/sign-out', requireAuth, auth.signOut)
