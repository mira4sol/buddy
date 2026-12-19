import { api } from '#/lib/api'
import type {
  AcademicCalendar,
  ClassDetail,
  ClassRole,
  ClassTerm,
  Course,
  CourseInfo,
  GroupRef,
  InviteLink,
  Member,
  StudyGroup,
  Term,
  TermInput,
  WeekInput,
  XpSettings,
} from '#/types/api'

const at = (classId: string, path = '') => `/classes/${classId}${path}`

export const getClass = (classId: string) => api.get<ClassDetail>(at(classId))
export const updateXp = (classId: string, input: XpSettings) => api.put<ClassDetail>(at(classId, '/xp'), input)

export const getClassCalendars = (classId: string) => api.get<Array<AcademicCalendar>>(at(classId, '/calendars'))
export const getTerms = (classId: string) => api.get<Array<ClassTerm>>(at(classId, '/terms'))
export const createTerm = (classId: string, input: TermInput) => api.post<Term>(at(classId, '/terms'), input)
export const updateTerm = (classId: string, termId: string, input: TermInput) =>
  api.patch<Term>(at(classId, `/terms/${termId}`), input)
export const activateTerm = (classId: string, termId: string) =>
  api.post<Term>(at(classId, `/terms/${termId}/activate`))

export const getClassCourses = (classId: string) => api.get<Array<Course>>(at(classId, '/courses'))
export const createCourse = (classId: string, input: CourseInfo) => api.post<Course>(at(classId, '/courses'), input)
export const updateCourse = (classId: string, courseId: string, input: CourseInfo) =>
  api.patch<Course>(at(classId, `/courses/${courseId}`), input)
export const deleteCourse = (classId: string, courseId: string) => api.delete(at(classId, `/courses/${courseId}`))
export const saveWeek = (classId: string, courseId: string, week: number, input: WeekInput) =>
  api.put<Course>(at(classId, `/courses/${courseId}/weeks/${week}`), input)

export const getGroups = (classId: string) => api.get<Array<StudyGroup>>(at(classId, '/groups'))
export const createGroup = (classId: string) => api.post<GroupRef>(at(classId, '/groups'), {})
export const renameGroup = (classId: string, groupId: string, name: string) =>
  api.patch<GroupRef>(at(classId, `/groups/${groupId}`), { name })
export const deleteGroup = (classId: string, groupId: string) => api.delete(at(classId, `/groups/${groupId}`))

export const getMembers = (classId: string) => api.get<Array<Member>>(at(classId, '/members'))
export const setMemberRole = (classId: string, userId: string, role: ClassRole) =>
  api.put(at(classId, `/members/${userId}/role`), { role })
export const setMemberGroup = (classId: string, userId: string, groupId: string | null) =>
  api.put(at(classId, `/members/${userId}/group`), { groupId })

export const getClassInvites = (classId: string) => api.get<Array<InviteLink>>(at(classId, '/invites'))
export const createInvite = (classId: string, input: { label: string; expiresOn: string | null }) =>
  api.post<Pick<InviteLink, 'id' | 'token' | 'label' | 'expiresOn'>>(at(classId, '/invites'), input)
export const revokeInvite = (classId: string, inviteId: string) => api.post(at(classId, `/invites/${inviteId}/revoke`))
