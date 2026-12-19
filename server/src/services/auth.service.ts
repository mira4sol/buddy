import { and, eq, isNull, or } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, classes, departments, inviteLinks, schools, universities, users } from '@/db/schema'
import { ForbiddenError } from '@/utils/errors'
import type { GoogleProfile } from './google.service'
import { findLiveInvite } from './invites.service'

type DomainRule = { emailDomain: string | null; strictDomain: boolean }

const assertUniversityDomain = (profile: GoogleProfile, rule: DomainRule | null): void => {
  if (!rule?.strictDomain || !rule.emailDomain) return
  const domain = rule.emailDomain
  // `hd` proves the university Workspace owns the account; a matching email alone does not.
  if (profile.hd !== domain || !profile.email.endsWith(`@${domain}`)) {
    throw new ForbiddenError(`Use your @${domain} account`, 'DOMAIN_NOT_ALLOWED')
  }
}

/**
 * Finds or creates the account for a Google profile.
 * Quad is invite-only: new students need a live class link (checked against their
 * university's strict-domain setting), and new admins need a live email-locked admin link.
 */
export const signIn = async (profile: GoogleProfile, inviteToken?: string): Promise<string> => {
  const invite = inviteToken ? await findLiveInvite(inviteToken) : null
  return db.transaction(async (tx) => {
    const matches = await tx
      .select({
        id: users.id,
        googleSub: users.googleSub,
        classId: classMembers.classId,
        emailDomain: universities.emailDomain,
        strictDomain: universities.strictDomain,
      })
      .from(users)
      .leftJoin(classMembers, eq(classMembers.userId, users.id))
      .leftJoin(classes, eq(classes.id, classMembers.classId))
      .leftJoin(departments, eq(departments.id, classes.departmentId))
      .leftJoin(schools, eq(schools.id, departments.schoolId))
      .leftJoin(universities, eq(universities.id, schools.universityId))
      .where(or(eq(users.googleSub, profile.googleSub), eq(users.email, profile.email)))
    const known = matches.find((u) => u.googleSub === profile.googleSub) ?? matches.at(0)

    // The address now belongs to a different Google account (a reissued mailbox).
    if (known?.googleSub && known.googleSub !== profile.googleSub) {
      throw new ForbiddenError('This email is linked to another Google account. Ask a Quad admin.', 'ACCOUNT_MISMATCH')
    }
    if (!known && !invite) {
      throw new ForbiddenError('Quad is invite-only. Open your class’s sign-up link first.', 'INVITE_REQUIRED')
    }

    const knownDomainRule: DomainRule | null = known?.classId
      ? { emailDomain: known.emailDomain, strictDomain: known.strictDomain ?? false }
      : null

    if (invite?.kind === 'admin') {
      if (profile.email.toLowerCase() !== invite.email.toLowerCase()) {
        throw new ForbiddenError('This invite link was created for a different email address.', 'INVITE_EMAIL_MISMATCH')
      }
      const [claimed] = await tx
        .update(inviteLinks)
        .set({ usedAt: new Date() })
        .where(and(eq(inviteLinks.id, invite.id), isNull(inviteLinks.usedAt), isNull(inviteLinks.revokedAt)))
        .returning({ id: inviteLinks.id })
      if (!claimed) {
        throw new ForbiddenError('This invite link no longer works. Ask for a new one.', 'INVITE_INVALID')
      }
    } else if (invite?.kind === 'class') {
      assertUniversityDomain(profile, known?.classId ? knownDomainRule : invite.university)
    } else {
      assertUniversityDomain(profile, knownDomainRule)
    }

    const details = {
      googleSub: profile.googleSub,
      email: profile.email,
      avatarUrl: profile.avatarUrl,
      ...(profile.name ? { fullName: profile.name } : {}),
      ...(invite?.kind === 'admin' ? { isAdmin: true } : {}),
    }
    let userId = known?.id
    if (userId) {
      await tx.update(users).set(details).where(eq(users.id, userId))
    } else {
      const [created] = await tx
        .insert(users)
        .values({ fullName: profile.email.split('@')[0], ...details })
        .returning({ id: users.id })
      userId = created.id
    }
    // Someone already in a class stays there, whichever link they opened. Admin invites never attach a class.
    if (!known?.classId && invite?.kind === 'class') {
      await tx.insert(classMembers).values({ userId, classId: invite.classId, inviteLinkId: invite.id })
    }
    return userId
  })
}
