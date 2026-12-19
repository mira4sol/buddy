import { and, eq, ilike, or } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, classTerms, courses, posts, studyGroups, users } from '@/db/schema'

const LIMIT = 5

/** Courses, people and notes of the viewer's class that contain the words typed. */
export const search = async (classId: string, query: string) => {
  const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`
  const [foundCourses, people, notes] = await Promise.all([
    db
      .select({ id: courses.id, code: courses.code, title: courses.title })
      .from(courses)
      .innerJoin(classTerms, eq(classTerms.id, courses.termId))
      .where(and(eq(classTerms.classId, classId), eq(classTerms.isActive, true), or(ilike(courses.title, pattern), ilike(courses.code, pattern))))
      .limit(LIMIT),
    db
      .select({ id: users.id, name: users.fullName, avatar: users.avatarUrl, groupName: studyGroups.name })
      .from(classMembers)
      .innerJoin(users, eq(users.id, classMembers.userId))
      .leftJoin(studyGroups, eq(studyGroups.id, classMembers.studyGroupId))
      .where(and(eq(classMembers.classId, classId), ilike(users.fullName, pattern)))
      .limit(LIMIT),
    db
      .select({ id: posts.id, body: posts.body, author: users.fullName })
      .from(posts)
      .innerJoin(users, eq(users.id, posts.authorId))
      .where(and(eq(posts.classId, classId), ilike(posts.body, pattern)))
      .limit(LIMIT),
  ])
  return { courses: foundCourses, people, notes: notes.map((n) => ({ ...n, body: n.body?.slice(0, 140) ?? '' })) }
}
