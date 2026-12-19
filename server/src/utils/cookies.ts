import type { CookieOptions } from 'express'
import { isProduction } from './constants/Env'
import { DAYS_IN_SESSION } from './constants/game'

export const SESSION_COOKIE = 'quad_session'
export const SIGN_IN_COOKIE = 'quad_sign_in'

/** Lax (not Strict) so the cookie survives the redirect back from Google. */
const base: CookieOptions = { httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/' }

export const SESSION_MS = DAYS_IN_SESSION * 86_400_000
export const SIGN_IN_MS = 10 * 60_000

export const sessionCookie: CookieOptions = { ...base, maxAge: SESSION_MS }
/** Only the two Google routes need it. */
export const signInCookie: CookieOptions = { ...base, path: '/api/v1/auth', maxAge: SIGN_IN_MS }
export const clearSession: CookieOptions = base
export const clearSignIn: CookieOptions = { ...base, path: '/api/v1/auth' }
