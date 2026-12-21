import type { Request } from 'express'
import { authOf, memberOf } from '@/middlewares/auth'
import { handle } from '@/middlewares/handle'
import * as feed from '@/services/feed.service'
import { idParams } from '@/utils/dto/common.dto'
import { editNoteSchema, feedQuery, noteSchema, replySchema } from '@/utils/dto/social.dto'

const viewer = (req: Request) => {
  const { userId, classId, studyGroupId, role } = memberOf(req)
  return { userId, classId, studyGroupId, canModerate: role !== 'student' || authOf(req).isAdmin }
}

export const list = handle({ query: feedQuery }, ({ query }, req) => feed.listPosts(viewer(req), query))
export const create = handle({ body: noteSchema }, ({ body }, req, res) => {
  res.status(201)
  return feed.createNote(viewer(req), body)
})
export const update = handle({ params: idParams('postId'), body: editNoteSchema }, ({ params, body }, req) =>
  feed.updateNote(viewer(req), params.postId, body)
)
export const remove = handle({ params: idParams('postId') }, ({ params }, req) => feed.deletePost(viewer(req), params.postId))
export const seen = handle({}, (_input, req) => feed.markFeedSeen(viewer(req).userId))

const pinning = (pinned: boolean) =>
  handle({ params: idParams('postId') }, ({ params }, req) => feed.setPinned(viewer(req), params.postId, pinned))
export const pin = pinning(true)
export const unpin = pinning(false)

const reaction = (on: boolean) =>
  handle({ params: idParams('postId') }, ({ params }, req) => {
    const { userId, classId } = viewer(req)
    return feed.setReaction(userId, classId, params.postId, on)
  })
export const react = reaction(true)
export const unreact = reaction(false)

export const replies = handle({ params: idParams('postId') }, ({ params }, req) => feed.listReplies(viewer(req), params.postId))
export const reply = handle({ params: idParams('postId'), body: replySchema }, ({ params, body }, req, res) => {
  const { userId, classId } = viewer(req)
  res.status(201)
  return feed.createReply(userId, classId, params.postId, body.body)
})
export const removeReply = handle({ params: idParams('replyId') }, ({ params }, req) => feed.deleteReply(viewer(req), params.replyId))
