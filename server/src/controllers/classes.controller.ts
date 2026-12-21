import { authOf } from '@/middlewares/auth'
import { handle } from '@/middlewares/handle'
import * as courses from '@/services/courses.service'
import * as groups from '@/services/groups.service'
import * as invites from '@/services/invites.service'
import * as members from '@/services/members.service'
import * as terms from '@/services/terms.service'
import { groupSchema, inviteSchema, newGroupSchema, termSchema, xpSettingsSchema } from '@/utils/dto/classes.dto'
import { idParams } from '@/utils/dto/common.dto'
import { courseSchema, weekParams, weekSchema } from '@/utils/dto/courses.dto'
import { memberGroupSchema, roleSchema } from '@/utils/dto/people.dto'

const inClass = idParams('classId')

export const show = handle({ params: inClass }, ({ params }) => terms.getClass(params.classId))
export const updateXp = handle({ params: inClass, body: xpSettingsSchema }, ({ params, body }) =>
  terms.updateXpSettings(params.classId, body)
)

export const listCalendars = handle({ params: inClass }, ({ params }) => terms.listAvailableCalendars(params.classId))
export const listTerms = handle({ params: inClass }, ({ params }) => terms.listTerms(params.classId))
export const createTerm = handle({ params: inClass, body: termSchema }, ({ params, body }, _req, res) => {
  res.status(201)
  return terms.createTerm(params.classId, body)
})
const termParams = idParams('classId', 'termId')
export const updateTerm = handle({ params: termParams, body: termSchema }, ({ params, body }) =>
  terms.updateTerm(params.classId, params.termId, body)
)
export const activateTerm = handle({ params: termParams }, ({ params }) => terms.activateTerm(params.classId, params.termId))

export const listCourses = handle({ params: inClass }, ({ params }) => courses.listCourses(params.classId))
export const createCourse = handle({ params: inClass, body: courseSchema }, ({ params, body }, _req, res) => {
  res.status(201)
  return courses.createCourse(params.classId, body)
})
const courseParams = idParams('classId', 'courseId')
export const updateCourse = handle({ params: courseParams, body: courseSchema }, ({ params, body }) =>
  courses.updateCourse(params.classId, params.courseId, body)
)
export const deleteCourse = handle({ params: courseParams }, ({ params }) => courses.deleteCourse(params.classId, params.courseId))
export const saveWeek = handle({ params: weekParams, body: weekSchema }, ({ params, body }) =>
  courses.saveWeek(params.classId, params.courseId, params.week, body)
)

export const listGroups = handle({ params: inClass }, ({ params }) => groups.listGroups(params.classId))
export const createGroup = handle({ params: inClass, body: newGroupSchema }, ({ params, body }, _req, res) => {
  res.status(201)
  return groups.createGroup(params.classId, body.name)
})
const groupParams = idParams('classId', 'groupId')
export const renameGroup = handle({ params: groupParams, body: groupSchema }, ({ params, body }) =>
  groups.renameGroup(params.classId, params.groupId, body.name)
)
export const deleteGroup = handle({ params: groupParams }, ({ params }) => groups.deleteGroup(params.classId, params.groupId))

export const listMembers = handle({ params: inClass }, ({ params }) => members.listMembers(params.classId))
const memberParams = idParams('classId', 'userId')
export const setRole = handle({ params: memberParams, body: roleSchema }, ({ params, body }, req) =>
  members.setRole(authOf(req).isAdmin, params.classId, params.userId, body.role)
)
export const setGroup = handle({ params: memberParams, body: memberGroupSchema }, ({ params, body }, req) =>
  members.setGroup(authOf(req).isAdmin, params.classId, params.userId, body.groupId)
)

export const listInvites = handle({ params: inClass }, ({ params }) => invites.listInvites(params.classId))
export const createInvite = handle({ params: inClass, body: inviteSchema }, ({ params, body }, req, res) => {
  res.status(201)
  return invites.createInvite(params.classId, authOf(req).userId, body)
})
export const revokeInvite = handle({ params: idParams('classId', 'inviteId') }, ({ params }) =>
  invites.revokeInvite(params.classId, params.inviteId)
)
