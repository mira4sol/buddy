import { Router } from 'express'
import * as me from '@/controllers/me.controller'

/** The signed-in student: profile, courses, ticks, ranks. Mounted behind requireAuth. */
export const meRoutes = Router()
  .get('/me', me.me)
  .patch('/me', me.updateMe)
  .get('/me/setup', me.setupOptions)
  .post('/me/setup', me.setup)
  .get('/me/stats', me.stats)
  .get('/me/notifications', me.notifications)
  .post('/me/notifications/read', me.markNotificationsRead)
  .get('/courses', me.courses)
  .get('/progress', me.progress)
  .put('/progress/:itemId', me.tick)
  .delete('/progress/:itemId', me.untick)
  .get('/leaderboard', me.leaderboard)
  .get('/leaderboard/groups', me.groupBoard)
  .get('/leaderboard/stars', me.starReaders)
  .get('/classmates/quiet', me.quietClassmates)
  .post('/classmates/:userId/nudge', me.nudgeClassmate)
  .get('/users/:userId/profile', me.userProfile)
  .get('/search', me.searchClass)
