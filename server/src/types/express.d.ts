import type { Auth } from '@/services/session.service'

declare global {
  namespace Express {
    interface Request {
      /** Set by requireAuth. */
      auth?: Auth
    }
  }
}
