import { api } from '#/lib/api'
import type { FeedFilter, FeedScope, Page, Post, PostTag, Reply } from '#/types/api'

export type NoteInput = {
  body: string
  tag: PostTag
  courseId: string | null
}

export type FeedParams = {
  scope: FeedScope
  filter?: FeedFilter
  courseId?: string | null
}

export const getPosts = ({ scope, filter = 'all', courseId }: FeedParams, cursor: string | null) => {
  const params = new URLSearchParams({ scope, filter })
  if (courseId) params.set('courseId', courseId)
  if (cursor) params.set('cursor', cursor)
  return api.get<Page<Post>>(`/posts?${params}`)
}
export const createPost = (input: NoteInput) => api.post('/posts', input)
export const updatePost = (id: string, input: NoteInput) => api.patch(`/posts/${id}`, input)
export const deletePost = (id: string) => api.delete(`/posts/${id}`)
export const setPostPinned = (id: string, pinned: boolean) =>
  pinned ? api.put<{ pinned: boolean }>(`/posts/${id}/pin`) : api.delete<{ pinned: boolean }>(`/posts/${id}/pin`)
export const setReaction = (id: string, on: boolean) =>
  on ? api.put(`/posts/${id}/reaction`) : api.delete(`/posts/${id}/reaction`)
export const getReplies = (postId: string) => api.get<Array<Reply>>(`/posts/${postId}/replies`)
export const createReply = (postId: string, body: string) => api.post(`/posts/${postId}/replies`, { body })
export const deleteReply = (id: string) => api.delete(`/posts/replies/${id}`)
export const markFeedSeen = () => api.post('/posts/seen')
