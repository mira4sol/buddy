import { queryOptions } from '@tanstack/react-query'
import { getAcademic, getAllInvites, getOverview, getUniversities, getUsers } from '#/services/admin.service'

export const adminQueries = {
  all: () => ['admin'] as const,
  overview: () => queryOptions({ queryKey: [...adminQueries.all(), 'overview'], queryFn: getOverview }),
  users: () => queryOptions({ queryKey: [...adminQueries.all(), 'users'], queryFn: getUsers }),
  invites: () => queryOptions({ queryKey: [...adminQueries.all(), 'invites'], queryFn: getAllInvites }),
  universities: () => queryOptions({ queryKey: [...adminQueries.all(), 'universities'], queryFn: getUniversities }),
  academic: () => queryOptions({ queryKey: [...adminQueries.all(), 'academic'], queryFn: getAcademic }),
}
