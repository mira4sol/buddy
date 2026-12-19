import { createHash, randomBytes } from 'node:crypto'
import { SignJWT, createRemoteJWKSet, jwtVerify } from 'jose'
import { z } from 'zod'
import { Env } from '@/utils/constants/Env'
import { SIGN_IN_MS } from '@/utils/cookies'
import { AppError, BadRequestError, ForbiddenError } from '@/utils/errors'

// Authorization-code flow with PKCE, state and nonce. What we need to check the
// answer travels in a short-lived signed cookie, so nothing is stored.

const endpoints = Env.GOOGLE_TEST_URL
  ? { authorize: `${Env.GOOGLE_TEST_URL}/authorize`, token: `${Env.GOOGLE_TEST_URL}/token`, keys: `${Env.GOOGLE_TEST_URL}/certs` }
  : {
      authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
      token: 'https://oauth2.googleapis.com/token',
      keys: 'https://www.googleapis.com/oauth2/v3/certs',
    }

const cookieKey = new TextEncoder().encode(Env.JWT_SECRET)
const COOKIE_AUDIENCE = 'quad-sign-in'
const googleKeys = createRemoteJWKSet(new URL(endpoints.keys))
const random = () => randomBytes(32).toString('base64url')

const attemptSchema = z.object({
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
  invite: z.string().optional(),
})

/** Where to send the browser, and the cookie value to check the answer with. */
export const beginSignIn = async (invite?: string, domainHint?: string | null) => {
  const attempt = { state: random(), nonce: random(), verifier: random(), invite }
  const url = new URL(endpoints.authorize)
  const params: Record<string, string> = {
    client_id: Env.GOOGLE_CLIENT_ID,
    redirect_uri: Env.GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }
  // Only a hint for Google's account picker; real domain enforcement lives in auth.service.ts.
  if (domainHint) params.hd = domainHint
  url.search = new URLSearchParams(params).toString()
  const cookie = await new SignJWT(attempt)
    .setProtectedHeader({ alg: 'HS256' })
    .setAudience(COOKIE_AUDIENCE)
    .setExpirationTime(new Date(Date.now() + SIGN_IN_MS))
    .sign(cookieKey)
  return { url: url.toString(), cookie }
}

const exchangeCode = async (code: string, verifier: string) => {
  const response = await fetch(endpoints.token, {
    method: 'POST',
    body: new URLSearchParams({
      code,
      client_id: Env.GOOGLE_CLIENT_ID,
      client_secret: Env.GOOGLE_CLIENT_SECRET,
      redirect_uri: Env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code',
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new AppError('Google didn’t accept the sign-in', 502, 'GOOGLE_FAILED')
  return z.object({ id_token: z.string() }).parse(await response.json()).id_token
}

const claimsSchema = z.object({
  sub: z.string(),
  nonce: z.string(),
  email: z.string().toLowerCase(),
  email_verified: z.boolean(),
  hd: z.string().optional(),
  name: z.string().optional(),
  picture: z.string().optional(),
})

const readIdToken = async (idToken: string, nonce: string) => {
  const { payload } = await jwtVerify(idToken, googleKeys, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: Env.GOOGLE_CLIENT_ID,
    algorithms: ['RS256'],
  })
  const claims = claimsSchema.parse(payload)
  if (claims.nonce !== nonce) throw new BadRequestError('Sign-in expired. Try again.', 'SIGN_IN_EXPIRED')
  if (!claims.email_verified) {
    throw new ForbiddenError('Your Google email must be verified to sign in.', 'EMAIL_UNVERIFIED')
  }
  return {
    googleSub: claims.sub,
    email: claims.email,
    hd: claims.hd?.toLowerCase() ?? null,
    name: claims.name ?? null,
    avatarUrl: claims.picture ?? null,
  }
}

export type GoogleProfile = Awaited<ReturnType<typeof readIdToken>>

/** Checks Google's answer and returns the person, with the invite they came from. */
export const finishSignIn = async (answer: { code: string; state: string }, cookie: string | undefined) => {
  const attempt = await jwtVerify(cookie ?? '', cookieKey, { audience: COOKIE_AUDIENCE, algorithms: ['HS256'] }).then(
    ({ payload }) => attemptSchema.parse(payload),
    () => null
  )
  if (!attempt || attempt.state !== answer.state) {
    throw new BadRequestError('Sign-in expired. Try again.', 'SIGN_IN_EXPIRED')
  }
  const idToken = await exchangeCode(answer.code, attempt.verifier)
  return { profile: await readIdToken(idToken, attempt.nonce), invite: attempt.invite }
}
