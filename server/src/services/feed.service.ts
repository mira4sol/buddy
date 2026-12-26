import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, classTerms, courses, notifications, postReactions, postReplies, posts, studyGroups, users } from '@/db/schema'
import type { ClassRole, PostTag } from '@/db/schema'
import { dayKey } from '@/utils/day'
import { BadRequestError, ForbiddenError, NotFoundError } from '@/utils/errors'

type Viewer = { userId: string; classId: string; studyGroupId: string | null; canModerate: boolean }
export type FeedFilter = 'all' | 'notes' | 'questions' | 'resources' | 'wins'

type PostRow = {
  id: string
  kind: 'win' | 'note'
  tag: PostTag | null
  pinned: boolean
  authorId: string
  author: string
  avatar: string | null
  authorRole: ClassRole | null
  authorGroup: string | null
  body: string | null
  courseId: string | null
  courseCode: string | null
  courseTitle: string | null
  week: number | null
  weekTitle: string | null
  xp: number | null
  reactions: number
  reacted: boolean
  replies: number
  editedAt: string | null
  createdAt: string
  /** Full-precision timestamps for keyset pagination. */
  at: string
  pinnedAt: string | null
}

const parseStampAndId = (raw: string) => {
  const [at, id] = raw.split('_')
  if (!id || Number.isNaN(Date.parse(at)) || !/^[0-9a-f-]{36}$/.test(id)) throw new BadRequestError('Bad cursor')
  return { at, id }
}

const readCursor = (cursor: string) => {
  if (cursor.startsWith('p:')) {
    const { at, id } = parseStampAndId(cursor.slice(2))
    return sql`and ((p.pinned_at is not null and (p.pinned_at, p.id) < (${at}::timestamptz, ${id}::uuid)) or p.pinned_at is null)`
  }
  const { at, id } = parseStampAndId(cursor)
  return sql`and p.pinned_at is null and (p.created_at, p.id) < (${at}::timestamptz, ${id}::uuid)`
}

const filterSql = (filter: FeedFilter) => {
  if (filter === 'questions') return sql`and p.kind = 'note' and p.tag = 'question'`
  if (filter === 'resources') return sql`and p.kind = 'note' and p.tag = 'resource'`
  if (filter === 'wins') return sql`and p.kind = 'win'`
  // `all` too: with a whole class finishing weeks, wins would bury the notes, so they only load on their own.
  return sql`and p.kind = 'note'`
}

/** Pinned notes first, then newest first, from the class or viewer's study group. Wins only come with the `wins` filter. */
export const listPosts = async (
  viewer: Viewer,
  input: { scope: 'class' | 'group'; filter: FeedFilter; courseId?: string; cursor?: string; limit: number }
) => {
  const rows = await db.execute<PostRow>(sql`
    select p.id, p.kind, p.tag, (p.pinned_at is not null) as pinned,
           u.id as "authorId", u.full_name as author, u.avatar_url as avatar,
           m.role as "authorRole", g.name as "authorGroup", p.body,
           c.id as "courseId", c.code as "courseCode", c.title as "courseTitle",
           w.week, w.title as "weekTitle", e.xp,
           (select count(*)::int from post_reactions r where r.post_id = p.id) as reactions,
           exists (select 1 from post_reactions r where r.post_id = p.id and r.user_id = ${viewer.userId}) as reacted,
           (select count(*)::int from post_replies r where r.post_id = p.id) as replies,
           to_char(p.edited_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "editedAt",
           to_char(p.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
           to_char(p.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at,
           to_char(p.pinned_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "pinnedAt"
    from posts p
    join users u on u.id = p.author_id
    left join class_members m on m.user_id = u.id
    left join study_groups g on g.id = m.study_group_id
    left join course_weeks w on w.id = p.week_id
    left join courses c on c.id = coalesce(p.course_id, w.course_id)
    left join xp_events e on e.week_id = p.week_id and e.user_id = p.author_id and e.kind = 'week'
    where p.class_id = ${viewer.classId}
      ${input.scope === 'group' ? sql`and m.study_group_id = ${viewer.studyGroupId}` : sql``}
      ${filterSql(input.filter)}
      ${input.courseId ? sql`and coalesce(p.course_id, w.course_id) = ${input.courseId}::uuid` : sql``}
      ${input.cursor ? readCursor(input.cursor) : sql``}
    order by (p.pinned_at is not null) desc, p.pinned_at desc nulls last, p.created_at desc, p.id desc
    limit ${input.limit + 1}`)
  const page = rows.slice(0, input.limit)
  const last = page.at(-1)
  const nextCursor =
    rows.length > input.limit && last
      ? last.pinnedAt
        ? `p:${last.pinnedAt}_${last.id}`
        : `${last.at}_${last.id}`
      : null
  return {
    items: page.map(({ at: _at, pinnedAt: _pinnedAt, ...post }) => ({
      ...post,
      canEdit: post.kind === 'note' && post.authorId === viewer.userId,
      canPin: post.kind === 'note' && viewer.canModerate,
      canDelete: post.kind === 'note' && (post.authorId === viewer.userId || viewer.canModerate),
    })),
    nextCursor,
  }
}

const assertCourseInClass = async (classId: string, courseId: string) => {
  const [course] = await db
    .select({ id: courses.id })
    .from(courses)
    .innerJoin(classTerms, eq(classTerms.id, courses.termId))
    .where(and(eq(courses.id, courseId), eq(classTerms.classId, classId)))
  if (!course) throw new NotFoundError('Course')
}

export const createNote = async (viewer: Viewer, input: { body: string; tag: PostTag; courseId: string | null }) => {
  if (input.tag === 'announcement' && !viewer.canModerate) {
    throw new ForbiddenError('Only class reps, moderators and admins can post announcements')
  }
  if (input.courseId) await assertCourseInClass(viewer.classId, input.courseId)
  const [post] = await db
    .insert(posts)
    .values({
      classId: viewer.classId,
      authorId: viewer.userId,
      kind: 'note',
      tag: input.tag,
      courseId: input.courseId,
      body: input.body,
    })
    .returning({ id: posts.id })
  return post
}

const requirePost = async (classId: string, postId: string) => {
  const [post] = await db
    .select({ id: posts.id, authorId: posts.authorId, kind: posts.kind })
    .from(posts)
    .where(and(eq(posts.id, postId), eq(posts.classId, classId)))
  if (!post) throw new NotFoundError('Post')
  return post
}

/** Authors edit their own notes (body, tag and course). */
export const updateNote = async (
  viewer: Viewer,
  postId: string,
  input: { body: string; tag: PostTag; courseId: string | null }
) => {
  const post = await requirePost(viewer.classId, postId)
  if (post.kind !== 'note' || post.authorId !== viewer.userId) {
    throw new ForbiddenError('You can only edit your own notes')
  }
  if (input.tag === 'announcement' && !viewer.canModerate) {
    throw new ForbiddenError('Only class reps, moderators and admins can post announcements')
  }
  if (input.courseId) await assertCourseInClass(viewer.classId, input.courseId)
  const [updated] = await db
    .update(posts)
    .set({ body: input.body, tag: input.tag, courseId: input.courseId, editedAt: sql`now()` })
    .where(eq(posts.id, postId))
    .returning({ id: posts.id })
  return updated
}

/** Reps, moderators and admins pin or unpin a note at the top of the feed. */
export const setPinned = async (viewer: Viewer, postId: string, pinned: boolean) => {
  if (!viewer.canModerate) throw new ForbiddenError('Only class reps, moderators and admins can pin posts')
  const post = await requirePost(viewer.classId, postId)
  if (post.kind !== 'note') throw new BadRequestError('Only notes can be pinned')
  await db
    .update(posts)
    .set({ pinnedAt: pinned ? sql`now()` : null })
    .where(eq(posts.id, postId))
  return { pinned }
}

/** Authors delete their notes; reps, moderators and admins delete any. Wins go when the week is unticked. */
export const deletePost = async (viewer: Viewer, postId: string): Promise<void> => {
  const post = await requirePost(viewer.classId, postId)
  if (post.kind !== 'note' || (post.authorId !== viewer.userId && !viewer.canModerate)) {
    throw new ForbiddenError('You can’t delete this post')
  }
  await db.delete(posts).where(eq(posts.id, postId))
}

export const setReaction = async (userId: string, classId: string, postId: string, on: boolean) => {
  await requirePost(classId, postId)
  if (on) await db.insert(postReactions).values({ postId, userId }).onConflictDoNothing()
  else await db.delete(postReactions).where(and(eq(postReactions.postId, postId), eq(postReactions.userId, userId)))
  return { reacted: on }
}

export const listReplies = async (viewer: Viewer, postId: string) => {
  await requirePost(viewer.classId, postId)
  const rows = await db
    .select({
      id: postReplies.id,
      authorId: users.id,
      author: users.fullName,
      avatar: users.avatarUrl,
      authorRole: classMembers.role,
      authorGroup: studyGroups.name,
      body: postReplies.body,
      createdAt: postReplies.createdAt,
    })
    .from(postReplies)
    .innerJoin(users, eq(users.id, postReplies.authorId))
    .leftJoin(classMembers, eq(classMembers.userId, users.id))
    .leftJoin(studyGroups, eq(studyGroups.id, classMembers.studyGroupId))
    .where(eq(postReplies.postId, postId))
    .orderBy(asc(postReplies.createdAt))
    .limit(200)
  return rows.map((r) => ({ ...r, canDelete: r.authorId === viewer.userId || viewer.canModerate }))
}

/** Adds a reply and tells the post's author. */
export const createReply = async (userId: string, classId: string, postId: string, body: string) => {
  const post = await requirePost(classId, postId)
  return db.transaction(async (tx) => {
    const [reply] = await tx.insert(postReplies).values({ postId, authorId: userId, body }).returning({ id: postReplies.id })
    if (post.authorId !== userId) {
      await tx.insert(notifications).values({ userId: post.authorId, actorId: userId, type: 'reply', postId, day: dayKey() })
    }
    return reply
  })
}

export const deleteReply = async (viewer: Viewer, replyId: string): Promise<void> => {
  const [reply] = await db
    .select({ authorId: postReplies.authorId })
    .from(postReplies)
    .innerJoin(posts, eq(posts.id, postReplies.postId))
    .where(and(eq(postReplies.id, replyId), eq(posts.classId, viewer.classId)))
  if (!reply) throw new NotFoundError('Reply')
  if (reply.authorId !== viewer.userId && !viewer.canModerate) throw new ForbiddenError('You can’t delete this reply')
  await db.delete(postReplies).where(eq(postReplies.id, replyId))
}

/** Clears the "new" count next to Feed. */
export const markFeedSeen = async (userId: string): Promise<void> => {
  await db.update(classMembers).set({ feedSeenAt: sql`now()` }).where(eq(classMembers.userId, userId))
}
