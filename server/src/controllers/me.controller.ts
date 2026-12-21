import { authOf, memberOf } from '@/middlewares/auth'
import { handle } from '@/middlewares/handle'
import { listCourses } from '@/services/courses.service'
import { listGroups } from '@/services/groups.service'
import {
  finishSetup,
  getMe,
  getMyStats,
  getStarReaders,
  getUserProfile,
  listNotifications,
  nudge,
  readNotifications,
  updateProfile,
} from '@/services/me.service'
import { getProgress, setTick } from '@/services/progress.service'
import { search } from '@/services/search.service'
import { getGroupBoard, getLeaderboard, getQuietClassmates } from '@/services/standings.service'
import { idParams } from '@/utils/dto/common.dto'
import { profileSchema, setupSchema } from '@/utils/dto/people.dto'
import { boardQuery, searchQuery } from '@/utils/dto/social.dto'

export const me = handle({}, (_input, req) => getMe(authOf(req)))
export const updateMe = handle({ body: profileSchema }, ({ body }, req) => updateProfile(authOf(req).userId, body))

/** The groups to pick from on the setup page. */
export const setupOptions = handle({}, async (_input, req) => ({ groups: await listGroups(memberOf(req).classId) }))
export const setup = handle({ body: setupSchema }, async ({ body }, req) => {
  const { userId, classId } = memberOf(req)
  await finishSetup(userId, classId, body)
})

export const stats = handle({}, (_input, req) => {
  const { userId, classId, studyGroupId } = memberOf(req)
  return getMyStats(userId, classId, studyGroupId)
})

export const notifications = handle({}, (_input, req) => listNotifications(authOf(req).userId))
export const markNotificationsRead = handle({}, (_input, req) => readNotifications(authOf(req).userId))

export const courses = handle({}, (_input, req) => listCourses(memberOf(req).classId))
export const progress = handle({}, (_input, req) => {
  const { userId, classId } = memberOf(req)
  return getProgress(userId, classId)
})

const setItem = (done: boolean) =>
  handle({ params: idParams('itemId') }, ({ params }, req) => {
    const { userId, classId } = memberOf(req)
    return setTick(userId, classId, params.itemId, done)
  })
export const tick = setItem(true)
export const untick = setItem(false)

export const leaderboard = handle({ query: boardQuery }, ({ query }, req) =>
  getLeaderboard(memberOf(req).classId, query.sort, query.period)
)
export const groupBoard = handle({}, (_input, req) => getGroupBoard(memberOf(req).classId))
export const starReaders = handle({}, (_input, req) => getStarReaders(memberOf(req).classId))
export const quietClassmates = handle({}, (_input, req) => {
  const { userId, classId } = memberOf(req)
  return getQuietClassmates(classId, userId)
})
export const nudgeClassmate = handle({ params: idParams('userId') }, async ({ params }, req) => {
  const { userId, classId } = memberOf(req)
  await nudge(userId, classId, params.userId)
})
export const searchClass = handle({ query: searchQuery }, ({ query }, req) => search(memberOf(req).classId, query.q))
export const userProfile = handle({ params: idParams('userId') }, ({ params }, req) => getUserProfile(authOf(req), params.userId))
