import { Router } from 'express'
import * as classes from '@/controllers/classes.controller'
import { requireAdmin, requireClassRole } from '@/middlewares/auth'

const rep = requireClassRole('rep')

/** The class console: the class's rep and moderators, and app admins. */
export const classRoutes = Router({ mergeParams: true })
  .use(requireClassRole('moderator'))
  .get('/', classes.show)
  .put('/xp', classes.updateXp)
  .get('/calendars', classes.listCalendars)
  .get('/terms', classes.listTerms)
  .post('/terms', rep, classes.createTerm)
  .patch('/terms/:termId', rep, classes.updateTerm)
  .post('/terms/:termId/activate', rep, classes.activateTerm)
  .get('/courses', classes.listCourses)
  .post('/courses', classes.createCourse)
  .patch('/courses/:courseId', classes.updateCourse)
  .delete('/courses/:courseId', classes.deleteCourse)
  .put('/courses/:courseId/weeks/:week', classes.saveWeek)
  .get('/groups', classes.listGroups)
  .post('/groups', classes.createGroup)
  .patch('/groups/:groupId', classes.renameGroup)
  .delete('/groups/:groupId', classes.deleteGroup)
  .get('/members', classes.listMembers)
  .put('/members/:userId/role', rep, classes.setRole)
  .put('/members/:userId/group', requireAdmin, classes.setGroup)
  .get('/invites', classes.listInvites)
  .post('/invites', classes.createInvite)
  .post('/invites/:inviteId/revoke', classes.revokeInvite)
