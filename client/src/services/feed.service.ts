import { api } from '#/lib/api'
import type { FeedScope, Page, Post, Reply } from '#/types/api'

export const getPosts = (scope: FeedScope, cursor: string | null) =>
  api.get<Page<Post>>(`/posts?${new URLSearchParams({ scope, ...(cursor ? { cursor } : {}) })}`)
export const createPost = (body: string) => api.post('/posts', { body })
export const deletePost = (id: string) => api.delete(`/posts/${id}`)
export const setReaction = (id: string, on: boolean) =>
  on ? api.put(`/posts/${id}/reaction`) : api.delete(`/posts/${id}/reaction`)
export const getReplies = (postId: string) => api.get<Array<Reply>>(`/posts/${postId}/replies`)
export const createReply = (postId: string, body: string) => api.post(`/posts/${postId}/replies`, { body })
export const deleteReply = (id: string) => api.delete(`/posts/replies/${id}`)
export const markFeedSeen = () => api.post('/posts/seen')
