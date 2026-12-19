import { api } from '#/lib/api'
import type {
  AcademicCalendar,
  AcademicCalendarInput,
  AdminOverview,
  AdminUser,
  GroupRef,
  InviteLink,
  SchoolNode,
  TermInput,
  University,
  UniversityInput,
} from '#/types/api'

export const getOverview = () => api.get<AdminOverview>('/admin/overview')
export const getUsers = () => api.get<Array<AdminUser>>('/admin/users')
export const getAllInvites = () => api.get<Array<InviteLink>>('/admin/invites')
export const createAdminInvite = (input: { label: string; email: string; expiresOn: string | null }) =>
  api.post<Pick<InviteLink, 'id' | 'token' | 'kind' | 'label' | 'email' | 'expiresOn'>>('/admin/invites', input)
export const revokeAdminInvite = (inviteId: string) => api.post(`/admin/invites/${inviteId}/revoke`)

export const getUniversities = () => api.get<Array<University>>('/admin/universities')
export const createUniversity = (input: UniversityInput) =>
  api.post<Pick<University, 'id' | 'name' | 'emailDomain' | 'strictDomain'>>('/admin/universities', input)
export const updateUniversity = (id: string, input: UniversityInput) =>
  api.patch<Pick<University, 'id' | 'name' | 'emailDomain' | 'strictDomain'>>(`/admin/universities/${id}`, input)

export const createAcademicCalendar = (universityId: string, input: AcademicCalendarInput) =>
  api.post<AcademicCalendar>(`/admin/universities/${universityId}/calendars`, input)
export const updateAcademicCalendar = (universityId: string, calendarId: string, input: AcademicCalendarInput) =>
  api.patch<AcademicCalendar>(`/admin/universities/${universityId}/calendars/${calendarId}`, input)
export const deleteAcademicCalendar = (universityId: string, calendarId: string) =>
  api.delete(`/admin/universities/${universityId}/calendars/${calendarId}`)

export const getAcademic = () => api.get<Array<SchoolNode>>('/admin/academic')

// Each of these answers with the id and name of what changed.
export const createSchool = (input: { name: string; universityId?: string }) => api.post<GroupRef>('/admin/schools', input)
export const renameSchool = (id: string, name: string) => api.patch<GroupRef>(`/admin/schools/${id}`, { name })
export const deleteSchool = (id: string) => api.delete(`/admin/schools/${id}`)

type DepartmentInput = { name: string; programme: string }
export const createDepartment = (input: DepartmentInput & { schoolId: string }) =>
  api.post<GroupRef>('/admin/departments', input)
export const updateDepartment = (id: string, input: DepartmentInput) =>
  api.patch<GroupRef>(`/admin/departments/${id}`, input)
export const deleteDepartment = (id: string) => api.delete(`/admin/departments/${id}`)

export const createClass = (input: { departmentId: string; name: string; term: TermInput }) =>
  api.post<GroupRef>('/admin/classes', input)
export const renameClass = (id: string, name: string) => api.patch<GroupRef>(`/admin/classes/${id}`, { name })
export const deleteClass = (id: string) => api.delete(`/admin/classes/${id}`)
