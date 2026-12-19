import { eq } from 'drizzle-orm'
import { SignJWT, jwtVerify } from 'jose'
import { db } from '@/db'
import { classMembers, sessions, users } from '@/db/schema'
import { Env } from '@/utils/constants/Env'
import { SESSION_MS } from '@/utils/cookies'
import { UnauthorizedError } from '@/utils/errors'

const key = new TextEncoder().encode(Env.JWT_SECRET)
const ISSUER = 'quad'
const AUDIENCE = 'quad-session'

/** Starts a 30-week session and returns the JWT for its cookie. */
export const createSession = async (userId: string, userAgent?: string): Promise<string> => {
  const expiresAt = new Date(Date.now() + SESSION_MS)
  const [session] = await db
    .insert(sessions)
    .values({ userId, userAgent: userAgent?.slice(0, 300), expiresAt })
    .returning({ id: sessions.id })
  return new SignJWT()
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setSubject(userId)
    .setJti(session.id)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(key)
}

/** Who a session cookie belongs to. Roles are read fresh, so changes apply at once. */
export const authenticate = async (token: string | undefined) => {
  if (!token) throw new UnauthorizedError()
  const payload = await jwtVerify(token, key, { issuer: ISSUER, audience: AUDIENCE, algorithms: ['HS256'] }).then(
    (result) => result.payload,
    () => null
  )
  if (!payload?.jti) throw new UnauthorizedError('Your session has ended. Sign in again.')
  const [row] = await db
    .select({
      sessionId: sessions.id,
      expiresAt: sessions.expiresAt,
      userId: users.id,
      isAdmin: users.isAdmin,
      classId: classMembers.classId,
      role: classMembers.role,
      studyGroupId: classMembers.studyGroupId,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(classMembers, eq(classMembers.userId, users.id))
    .where(eq(sessions.id, payload.jti))
  if (!row || row.userId !== payload.sub || row.expiresAt <= new Date()) {
    throw new UnauthorizedError('Your session has ended. Sign in again.')
  }
  return {
    sessionId: row.sessionId,
    userId: row.userId,
    isAdmin: row.isAdmin,
    member:
      row.classId && row.role ? { classId: row.classId, role: row.role, studyGroupId: row.studyGroupId } : null,
  }
}

export type Auth = Awaited<ReturnType<typeof authenticate>>

export const endSession = async (sessionId: string): Promise<void> => {
  await db.delete(sessions).where(eq(sessions.id, sessionId))
}
