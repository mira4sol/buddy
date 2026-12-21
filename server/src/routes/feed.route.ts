import { Router } from 'express'
import * as feed from '@/controllers/feed.controller'

export const feedRoutes = Router()
  .get('/', feed.list)
  .post('/', feed.create)
  .post('/seen', feed.seen)
  .patch('/:postId', feed.update)
  .delete('/:postId', feed.remove)
  .put('/:postId/pin', feed.pin)
  .delete('/:postId/pin', feed.unpin)
  .put('/:postId/reaction', feed.react)
  .delete('/:postId/reaction', feed.unreact)
  .get('/:postId/replies', feed.replies)
  .post('/:postId/replies', feed.reply)
  .delete('/replies/:replyId', feed.removeReply)
