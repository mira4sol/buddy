import type { Request, RequestHandler } from 'express'
import { parseCookie } from 'cookie'
import { type ClassRole } from '@/db/schema'
import { authenticate } from '@/services/session.service'
import { SESSION_COOKIE } from '@/utils/cookies'
import { ForbiddenError, UnauthorizedError } from '@/utils/errors'

export const readCookie = (req: Request, name: string) => parseCookie(req.headers.cookie ?? '')[name]

/** The signed-in person. Only call behind requireAuth. */
export const authOf = (req: Request) => {
  if (!req.auth) throw new UnauthorizedError()
  return req.auth
}

/** The signed-in person's class membership; a 403 when they have none. */
export const memberOf = (req: Request) => {
  const auth = authOf(req)
  if (!auth.member) throw new ForbiddenError('Join a class first', 'NO_CLASS')
  return { userId: auth.userId, ...auth.member }
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  req.auth = await authenticate(readCookie(req, SESSION_COOKIE))
  next()
}

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!authOf(req).isAdmin) throw new ForbiddenError('Only an app admin can do that')
  next()
}

const rank: Record<ClassRole, number> = { student: 0, moderator: 1, rep: 2 }

/** Admins, or members of the class in the URL with at least this role. */
export const requireClassRole =
  (role: 'moderator' | 'rep'): RequestHandler =>
  (req, _res, next) => {
    const { isAdmin, member } = authOf(req)
    const allowed = isAdmin || (member?.classId === req.params.classId && rank[member?.role ?? 'student'] >= rank[role])
    if (!allowed) {
      throw new ForbiddenError(role === 'rep' ? 'Only the class rep or an admin can do that' : 'Only class reps and moderators can do that')
    }
    next()
  }
