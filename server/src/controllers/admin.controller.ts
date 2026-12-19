import { authOf } from '@/middlewares/auth'
import { handle } from '@/middlewares/handle'
import * as admin from '@/services/admin.service'
import { createAdminInvite as makeAdminInvite, listInvites, revokeAdminInvite as stopAdminInvite } from '@/services/invites.service'
import {
  academicCalendarSchema,
  adminInviteSchema,
  classNameSchema,
  departmentSchema,
  newClassSchema,
  newDepartmentSchema,
  schoolSchema,
  universitySchema,
} from '@/utils/dto/classes.dto'
import { idParams } from '@/utils/dto/common.dto'

const byId = idParams('id')
const calendarParams = idParams('id', 'calendarId')

export const overview = handle({}, () => admin.getOverview())
export const users = handle({}, () => admin.listUsers())
export const invites = handle({}, () => listInvites())
export const createAdminInvite = handle({ body: adminInviteSchema }, ({ body }, req, res) => {
  res.status(201)
  return makeAdminInvite(authOf(req).userId, body)
})
export const revokeAdminInvite = handle({ params: byId }, ({ params }) => stopAdminInvite(params.id))

export const universities = handle({}, () => admin.listUniversities())
export const createUniversity = handle({ body: universitySchema }, ({ body }, _req, res) => {
  res.status(201)
  return admin.createUniversity(body)
})
export const updateUniversity = handle({ params: byId, body: universitySchema }, ({ params, body }) =>
  admin.updateUniversity(params.id, body)
)
export const createAcademicCalendar = handle({ params: byId, body: academicCalendarSchema }, ({ params, body }, _req, res) => {
  res.status(201)
  return admin.createAcademicCalendar(params.id, body)
})
export const updateAcademicCalendar = handle({ params: calendarParams, body: academicCalendarSchema }, ({ params, body }) =>
  admin.updateAcademicCalendar(params.id, params.calendarId, body)
)
export const deleteAcademicCalendar = handle({ params: calendarParams }, ({ params }) =>
  admin.deleteAcademicCalendar(params.id, params.calendarId)
)

export const academic = handle({}, () => admin.getAcademicTree())

export const createSchool = handle({ body: schoolSchema }, ({ body }, _req, res) => {
  res.status(201)
  return admin.createSchool(body.name, body.universityId)
})
export const renameSchool = handle({ params: byId, body: schoolSchema }, ({ params, body }) => admin.renameSchool(params.id, body.name))
export const deleteSchool = handle({ params: byId }, ({ params }) => admin.deleteSchool(params.id))

export const createDepartment = handle({ body: newDepartmentSchema }, ({ body }, _req, res) => {
  res.status(201)
  return admin.createDepartment(body)
})
export const updateDepartment = handle({ params: byId, body: departmentSchema }, ({ params, body }) => admin.updateDepartment(params.id, body))
export const deleteDepartment = handle({ params: byId }, ({ params }) => admin.deleteDepartment(params.id))

export const createClass = handle({ body: newClassSchema }, ({ body }, _req, res) => {
  res.status(201)
  return admin.createClass(body)
})
export const renameClass = handle({ params: byId, body: classNameSchema }, ({ params, body }) => admin.renameClass(params.id, body.name))
export const deleteClass = handle({ params: byId }, ({ params }) => admin.deleteClass(params.id))
