import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, studyGroups, users } from '@/db/schema'
import type { ClassRole } from '@/db/schema'
import { dayKey } from '@/utils/day'
import { ConflictError, ForbiddenError, NotFoundError } from '@/utils/errors'
import { requireGroup } from './groups.service'

/** Everyone in a class, for its rep, moderators and admins. */
export const listMembers = async (classId: string) => {
  const rows = await db
    .select({
      id: users.id,
      name: users.fullName,
      email: users.email,
      avatar: users.avatarUrl,
      whatsapp: users.whatsapp,
      role: classMembers.role,
      roleSince: classMembers.roleSince,
      groupId: classMembers.studyGroupId,
      groupName: studyGroups.name,
      joinedAt: classMembers.joinedAt,
    })
    .from(classMembers)
    .innerJoin(users, eq(users.id, classMembers.userId))
    .leftJoin(studyGroups, eq(studyGroups.id, classMembers.studyGroupId))
    .where(eq(classMembers.classId, classId))
    .orderBy(asc(users.fullName))
  return rows.map(({ roleSince, joinedAt, ...m }) => ({ ...m, roleSinceDay: dayKey(roleSince), joinedDay: dayKey(joinedAt) }))
}

const inClass = (classId: string, userId: string) => and(eq(classMembers.userId, userId), eq(classMembers.classId, classId))

/** Admins set any role. A class rep can only make someone a moderator, or a student again. */
export const setRole = async (byAdmin: boolean, classId: string, userId: string, role: ClassRole) => {
  const [member] = await db.select({ role: classMembers.role }).from(classMembers).where(inClass(classId, userId))
  if (!member) throw new NotFoundError('Student')
  if (!byAdmin && (role === 'rep' || member.role === 'rep')) {
    throw new ForbiddenError('Only an app admin can set or change the class rep')
  }
  if (member.role === role) return { userId, role }
  await db.update(classMembers).set({ role, roleSince: sql`now()` }).where(inClass(classId, userId))
  return { userId, role }
}

/**
 * Admins can move any student or remove them from a group (null).
 * Class reps and moderators can only move a student who already has a group to another group.
 */
export const setGroup = async (byAdmin: boolean, classId: string, userId: string, groupId: string | null) => {
  const [member] = await db
    .select({ studyGroupId: classMembers.studyGroupId })
    .from(classMembers)
    .where(inClass(classId, userId))
  if (!member) throw new NotFoundError('Student')
  if (!byAdmin) {
    if (groupId === null) throw new ForbiddenError('Only an app admin can remove someone from their study group')
    if (member.studyGroupId === null) {
      throw new ConflictError('This student has not finished setup yet', 'SETUP_PENDING')
    }
  }
  if (groupId) await requireGroup(classId, groupId)
  if (member.studyGroupId === groupId) return { userId, groupId }
  await db.update(classMembers).set({ studyGroupId: groupId }).where(inClass(classId, userId))
  return { userId, groupId }
}
