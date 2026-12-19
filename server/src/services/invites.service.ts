import { randomInt } from 'node:crypto'
import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { db } from '@/db'
import { classMembers, classes, departments, inviteLinks, schools, universities, users } from '@/db/schema'
import { dayKey } from '@/utils/day'
import { BadRequestError, ForbiddenError, NotFoundError } from '@/utils/errors'

type InviteState = { expiresOn: string | null; revokedAt: Date | null; usedAt: Date | null }
export type InviteStatus = 'active' | 'used' | 'expired' | 'revoked'

export type UniversityDomainPolicy = {
  id: string
  name: string
  emailDomain: string | null
  strictDomain: boolean
}

export type LiveInvite =
  | {
      kind: 'admin'
      id: string
      token: string
      email: string
      label: string
      expiresOn: string | null
    }
  | {
      kind: 'class'
      id: string
      token: string
      classId: string
      label: string
      expiresOn: string | null
      university: UniversityDomainPolicy
    }

const statusOf = (invite: InviteState): InviteStatus => {
  if (invite.revokedAt) return 'revoked'
  if (invite.usedAt) return 'used'
  return invite.expiresOn !== null && invite.expiresOn < dayKey() ? 'expired' : 'active'
}

// No 0/o, 1/l/i: people read these links out loud.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'
export const newInviteToken = () => Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

const byTokenWithUniversity = async (token: string) => {
  const [row] = await db
    .select({
      id: inviteLinks.id,
      token: inviteLinks.token,
      kind: inviteLinks.kind,
      classId: inviteLinks.classId,
      email: inviteLinks.email,
      label: inviteLinks.label,
      expiresOn: inviteLinks.expiresOn,
      usedAt: inviteLinks.usedAt,
      revokedAt: inviteLinks.revokedAt,
      universityId: universities.id,
      universityName: universities.name,
      emailDomain: universities.emailDomain,
      strictDomain: universities.strictDomain,
    })
    .from(inviteLinks)
    .leftJoin(classes, eq(classes.id, inviteLinks.classId))
    .leftJoin(departments, eq(departments.id, classes.departmentId))
    .leftJoin(schools, eq(schools.id, departments.schoolId))
    .leftJoin(universities, eq(universities.id, schools.universityId))
    .where(eq(inviteLinks.token, token))
  return row ?? null
}

/** The invite behind a token; throws unless it still accepts sign-ups. */
export const findLiveInvite = async (token: string): Promise<LiveInvite> => {
  const row = await byTokenWithUniversity(token)
  if (!row || statusOf(row) !== 'active') {
    throw new ForbiddenError('This invite link no longer works. Ask for a new one.', 'INVITE_INVALID')
  }
  if (row.kind === 'admin') {
    if (!row.email) throw new ForbiddenError('This invite link no longer works. Ask for a new one.', 'INVITE_INVALID')
    return { kind: 'admin', id: row.id, token: row.token, email: row.email, label: row.label, expiresOn: row.expiresOn }
  }
  if (!row.classId || !row.universityId || !row.universityName) {
    throw new ForbiddenError('This invite link no longer works. Ask for a new one.', 'INVITE_INVALID')
  }
  return {
    kind: 'class',
    id: row.id,
    token: row.token,
    classId: row.classId,
    label: row.label,
    expiresOn: row.expiresOn,
    university: {
      id: row.universityId,
      name: row.universityName,
      emailDomain: row.emailDomain,
      strictDomain: row.strictDomain ?? false,
    },
  }
}

/** Domain hint for Google's account picker; only returned for live strict-domain class invites. */
export const getInviteDomainHint = async (token: string): Promise<string | null> => {
  const row = await byTokenWithUniversity(token)
  if (!row || statusOf(row) !== 'active' || row.kind !== 'class') return null
  return row.strictDomain && row.emailDomain ? row.emailDomain : null
}

/** What the public join page shows. Admin previews intentionally omit the raw email. */
export const previewInvite = async (token: string) => {
  const [row] = await db
    .select({
      kind: inviteLinks.kind,
      label: inviteLinks.label,
      expiresOn: inviteLinks.expiresOn,
      usedAt: inviteLinks.usedAt,
      revokedAt: inviteLinks.revokedAt,
      className: classes.name,
      department: departments.name,
      programme: departments.programme,
      school: schools.name,
      university: universities.name,
      emailDomain: universities.emailDomain,
      strictDomain: universities.strictDomain,
    })
    .from(inviteLinks)
    .leftJoin(classes, eq(classes.id, inviteLinks.classId))
    .leftJoin(departments, eq(departments.id, classes.departmentId))
    .leftJoin(schools, eq(schools.id, departments.schoolId))
    .leftJoin(universities, eq(universities.id, schools.universityId))
    .where(eq(inviteLinks.token, token))
  if (!row) throw new NotFoundError('Invite link')
  const status = statusOf({ expiresOn: row.expiresOn, revokedAt: row.revokedAt, usedAt: row.usedAt })
  if (row.kind === 'admin') {
    return { kind: 'admin' as const, label: row.label, expiresOn: row.expiresOn, status }
  }
  return {
    kind: 'class' as const,
    label: row.label,
    expiresOn: row.expiresOn,
    status,
    className: row.className ?? '',
    department: row.department ?? '',
    programme: row.programme ?? '',
    school: row.school ?? '',
    university: row.university ?? '',
    emailDomain: row.emailDomain,
    strictDomain: row.strictDomain ?? false,
  }
}

/** Newest first; every class and admin link when no class is given. */
export const listInvites = async (classId?: string) => {
  const rows = await db
    .select({
      id: inviteLinks.id,
      token: inviteLinks.token,
      kind: inviteLinks.kind,
      label: inviteLinks.label,
      email: inviteLinks.email,
      classId: inviteLinks.classId,
      className: classes.name,
      department: departments.name,
      programme: departments.programme,
      expiresOn: inviteLinks.expiresOn,
      usedAt: inviteLinks.usedAt,
      revokedAt: inviteLinks.revokedAt,
      createdAt: inviteLinks.createdAt,
      createdBy: users.fullName,
      uses: count(classMembers.userId),
    })
    .from(inviteLinks)
    .leftJoin(classes, eq(classes.id, inviteLinks.classId))
    .leftJoin(departments, eq(departments.id, classes.departmentId))
    .leftJoin(users, eq(users.id, inviteLinks.createdBy))
    .leftJoin(classMembers, eq(classMembers.inviteLinkId, inviteLinks.id))
    .where(classId ? and(eq(inviteLinks.kind, 'class'), eq(inviteLinks.classId, classId)) : undefined)
    .groupBy(inviteLinks.id, classes.id, departments.id, users.id)
    .orderBy(desc(inviteLinks.createdAt))
  return rows.map(({ revokedAt, usedAt, createdAt, uses, ...invite }) => ({
    ...invite,
    uses: invite.kind === 'admin' ? (usedAt ? 1 : 0) : uses,
    status: statusOf({ expiresOn: invite.expiresOn, revokedAt, usedAt }),
    revokedDay: revokedAt ? dayKey(revokedAt) : null,
    createdDay: dayKey(createdAt),
  }))
}

export const createInvite = async (
  classId: string,
  createdBy: string,
  input: { label: string; expiresOn: string | null }
) => {
  if (input.expiresOn !== null && input.expiresOn < dayKey()) throw new BadRequestError('Pick an expiry day that hasn’t passed')
  const [invite] = await db
    .insert(inviteLinks)
    .values({ ...input, kind: 'class', classId, email: null, createdBy, token: newInviteToken() })
    .returning({ id: inviteLinks.id, token: inviteLinks.token, label: inviteLinks.label, expiresOn: inviteLinks.expiresOn })
  return invite
}

/** Creates a single-use, email-locked invite for a standalone app admin (not attached to any university). */
export const createAdminInvite = async (
  createdBy: string,
  input: { label: string; email: string; expiresOn: string | null }
) => {
  if (input.expiresOn !== null && input.expiresOn < dayKey()) throw new BadRequestError('Pick an expiry day that hasn’t passed')
  const email = input.email.trim().toLowerCase()
  const [invite] = await db
    .insert(inviteLinks)
    .values({
      token: newInviteToken(),
      kind: 'admin',
      classId: null,
      email,
      label: input.label,
      expiresOn: input.expiresOn,
      createdBy,
    })
    .returning({
      id: inviteLinks.id,
      token: inviteLinks.token,
      kind: inviteLinks.kind,
      label: inviteLinks.label,
      email: inviteLinks.email,
      expiresOn: inviteLinks.expiresOn,
    })
  return invite
}

/** Stops new sign-ups. Accounts already made with the link keep working. */
export const revokeInvite = async (classId: string, inviteId: string): Promise<void> => {
  const inClass = and(eq(inviteLinks.id, inviteId), eq(inviteLinks.kind, 'class'), eq(inviteLinks.classId, classId))
  const [found] = await db.select({ id: inviteLinks.id }).from(inviteLinks).where(inClass)
  if (!found) throw new NotFoundError('Invite link')
  await db.update(inviteLinks).set({ revokedAt: new Date() }).where(and(inClass, isNull(inviteLinks.revokedAt)))
}

/** Stops an unused admin invite from being claimed. */
export const revokeAdminInvite = async (inviteId: string): Promise<void> => {
  const isAdminInvite = and(eq(inviteLinks.id, inviteId), eq(inviteLinks.kind, 'admin'))
  const [found] = await db.select({ id: inviteLinks.id }).from(inviteLinks).where(isAdminInvite)
  if (!found) throw new NotFoundError('Invite link')
  await db.update(inviteLinks).set({ revokedAt: new Date() }).where(and(isAdminInvite, isNull(inviteLinks.revokedAt)))
}
