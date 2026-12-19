import { and, asc, eq, sql } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, notifications, postReactions, postReplies, posts, users } from '@/db/schema'
import { dayKey } from '@/utils/day'
import { BadRequestError, ForbiddenError, NotFoundError } from '@/utils/errors'

type Viewer = { userId: string; classId: string; studyGroupId: string | null; canModerate: boolean }

type PostRow = {
  id: string
  kind: 'win' | 'note'
  authorId: string
  author: string
  avatar: string | null
  body: string | null
  courseCode: string | null
  courseTitle: string | null
  week: number | null
  weekTitle: string | null
  xp: number | null
  reactions: number
  reacted: boolean
  replies: number
  createdAt: string
  /** Full-precision timestamp for the cursor. */
  at: string
}

const readCursor = (cursor: string) => {
  const [at, id] = cursor.split('_')
  if (!id || Number.isNaN(Date.parse(at)) || !/^[0-9a-f-]{36}$/.test(id)) throw new BadRequestError('Bad cursor')
  return sql`and (p.created_at, p.id) < (${at}::timestamptz, ${id}::uuid)`
}

/** Newest first: finished weeks and notes from the class, or just the viewer's study group. */
export const listPosts = async (viewer: Viewer, input: { scope: 'class' | 'group'; cursor?: string; limit: number }) => {
  const rows = await db.execute<PostRow>(sql`
    select p.id, p.kind, u.id as "authorId", u.full_name as author, u.avatar_url as avatar, p.body,
           c.code as "courseCode", c.title as "courseTitle", w.week, w.title as "weekTitle", e.xp,
           (select count(*)::int from post_reactions r where r.post_id = p.id) as reactions,
           exists (select 1 from post_reactions r where r.post_id = p.id and r.user_id = ${viewer.userId}) as reacted,
           (select count(*)::int from post_replies r where r.post_id = p.id) as replies,
           to_char(p.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "createdAt",
           to_char(p.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as at
    from posts p
    join users u on u.id = p.author_id
    left join class_members m on m.user_id = u.id
    left join course_weeks w on w.id = p.week_id
    left join courses c on c.id = w.course_id
    left join xp_events e on e.week_id = p.week_id and e.user_id = p.author_id and e.kind = 'week'
    where p.class_id = ${viewer.classId}
      ${input.scope === 'group' ? sql`and m.study_group_id = ${viewer.studyGroupId}` : sql``}
      ${input.cursor ? readCursor(input.cursor) : sql``}
    order by p.created_at desc, p.id desc
    limit ${input.limit + 1}`)
  const page = rows.slice(0, input.limit)
  const last = page.at(-1)
  return {
    items: page.map(({ at: _at, ...post }) => ({
      ...post,
      canDelete: post.kind === 'note' && (post.authorId === viewer.userId || viewer.canModerate),
    })),
    nextCursor: rows.length > input.limit && last ? `${last.at}_${last.id}` : null,
  }
}

export const createNote = async (userId: string, classId: string, body: string) => {
  const [post] = await db.insert(posts).values({ classId, authorId: userId, kind: 'note', body }).returning({ id: posts.id })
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
      body: postReplies.body,
      createdAt: postReplies.createdAt,
    })
    .from(postReplies)
    .innerJoin(users, eq(users.id, postReplies.authorId))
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
