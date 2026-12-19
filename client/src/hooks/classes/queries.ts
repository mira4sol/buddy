import { queryOptions } from '@tanstack/react-query'
import { getClass, getClassCalendars, getClassCourses, getClassInvites, getGroups, getMembers, getTerms } from '#/services/classes.service'

/** The class console's data, per class (admins can open any). */
export const classQueries = {
  all: (classId: string) => ['class', classId] as const,
  detail: (id: string) => queryOptions({ queryKey: [...classQueries.all(id), 'detail'], queryFn: () => getClass(id) }),
  calendars: (id: string) =>
    queryOptions({ queryKey: [...classQueries.all(id), 'calendars'], queryFn: () => getClassCalendars(id) }),
  terms: (id: string) => queryOptions({ queryKey: [...classQueries.all(id), 'terms'], queryFn: () => getTerms(id) }),
  courses: (id: string) =>
    queryOptions({ queryKey: [...classQueries.all(id), 'courses'], queryFn: () => getClassCourses(id) }),
  groups: (id: string) => queryOptions({ queryKey: [...classQueries.all(id), 'groups'], queryFn: () => getGroups(id) }),
  members: (id: string) =>
    queryOptions({ queryKey: [...classQueries.all(id), 'members'], queryFn: () => getMembers(id) }),
  invites: (id: string) =>
    queryOptions({ queryKey: [...classQueries.all(id), 'invites'], queryFn: () => getClassInvites(id) }),
}
