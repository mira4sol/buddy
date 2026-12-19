import { and, count, eq } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, studyGroups } from '@/db/schema'
import { ConflictError, NotFoundError } from '@/utils/errors'

/** Groups of a class with their member counts, "Study group 2" before "Study group 10". */
export const listGroups = async (classId: string) => {
  const rows = await db
    .select({ id: studyGroups.id, name: studyGroups.name, members: count(classMembers.userId) })
    .from(studyGroups)
    .leftJoin(classMembers, eq(classMembers.studyGroupId, studyGroups.id))
    .where(eq(studyGroups.classId, classId))
    .groupBy(studyGroups.id)
  return rows.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
}

/** Creates a group; without a name it takes the next free "Study group N". */
export const createGroup = async (classId: string, name?: string) => {
  const taken = new Set((await listGroups(classId)).map((g) => g.name))
  let next = taken.size + 1
  while (taken.has(`Study group ${next}`)) next += 1
  const [group] = await db
    .insert(studyGroups)
    .values({ classId, name: name ?? `Study group ${next}` })
    .returning({ id: studyGroups.id, name: studyGroups.name })
  return group
}

const inClass = (classId: string, groupId: string) => and(eq(studyGroups.id, groupId), eq(studyGroups.classId, classId))

export const renameGroup = async (classId: string, groupId: string, name: string) => {
  const [group] = await db
    .update(studyGroups)
    .set({ name })
    .where(inClass(classId, groupId))
    .returning({ id: studyGroups.id, name: studyGroups.name })
  if (!group) throw new NotFoundError('Study group')
  return group
}

/** Only an empty group can go. */
export const deleteGroup = async (classId: string, groupId: string): Promise<void> => {
  const group = (await listGroups(classId)).find((g) => g.id === groupId)
  if (!group) throw new NotFoundError('Study group')
  if (group.members > 0) throw new ConflictError(`${group.name} still has members`, 'GROUP_NOT_EMPTY')
  await db.delete(studyGroups).where(inClass(classId, groupId))
}

/** Throws unless the group belongs to the class. */
export const requireGroup = async (classId: string, groupId: string) => {
  const [group] = await db.select({ id: studyGroups.id, name: studyGroups.name }).from(studyGroups).where(inClass(classId, groupId))
  if (!group) throw new NotFoundError('Study group')
  return group
}
