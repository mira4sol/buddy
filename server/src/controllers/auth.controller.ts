import type { RequestHandler } from 'express'
import { z } from 'zod'
import { authOf, readCookie } from '@/middlewares/auth'
import { handle } from '@/middlewares/handle'
import { signIn } from '@/services/auth.service'
import { beginSignIn, finishSignIn } from '@/services/google.service'
import { getInviteDomainHint, previewInvite } from '@/services/invites.service'
import { createSession, endSession } from '@/services/session.service'
import { Env } from '@/utils/constants/Env'
import { SESSION_COOKIE, SIGN_IN_COOKIE, clearSession, clearSignIn, sessionCookie, signInCookie } from '@/utils/cookies'
import { AppError } from '@/utils/errors'
import { logger } from '@/utils/logger'

const tokenSchema = z.string().regex(/^[a-z0-9]{6,40}$/)

const toApp = (path: string, query?: Record<string, string>) => {
  const url = new URL(path, Env.FRONTEND_URL)
  if (query) url.search = new URLSearchParams(query).toString()
  return url.toString()
}

export const invitePreview = handle({ params: z.object({ token: tokenSchema }) }, ({ params }) => previewInvite(params.token))

/** Sends the browser to Google. */
export const google = handle({ query: z.object({ invite: tokenSchema.optional() }) }, async ({ query }, _req, res) => {
  const domainHint = query.invite ? await getInviteDomainHint(query.invite) : null
  const { url, cookie } = await beginSignIn(query.invite, domainHint)
  res.cookie(SIGN_IN_COOKIE, cookie, signInCookie).redirect(url)
})

const answerSchema = z.object({ code: z.string(), state: z.string() })

/** Google sends the browser back here. This is a page load, so every outcome is a redirect into the app. */
export const googleCallback: RequestHandler = async (req, res) => {
  res.clearCookie(SIGN_IN_COOKIE, clearSignIn)
  try {
    const answer = answerSchema.safeParse(req.query)
    if (!answer.success) {
      res.redirect(toApp('/login', { error: 'CANCELLED' }))
      return
    }
    const { profile, invite } = await finishSignIn(answer.data, readCookie(req, SIGN_IN_COOKIE))
    const userId = await signIn(profile, invite)
    res.cookie(SESSION_COOKIE, await createSession(userId, req.get('user-agent')), sessionCookie)
    // The app itself sends first-timers on to /setup.
    res.redirect(toApp('/'))
  } catch (error) {
    if (!(error instanceof AppError) || error.status >= 500) logger.error('Google sign-in failed', error)
    res.redirect(toApp('/login', { error: error instanceof AppError ? error.code : 'GOOGLE_FAILED' }))
  }
}

export const signOut = handle({}, async (_input, req, res) => {
  await endSession(authOf(req).sessionId)
  res.clearCookie(SESSION_COOKIE, clearSession)
})
