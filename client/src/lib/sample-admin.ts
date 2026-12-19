// Sample data for the admin console until the API is wired up. Users are
// generated from a fixed seed, so every load shows the same people.
import { addDays, dayKey } from '#/lib/date'
import { departments, people, schools } from '#/lib/sample-data'
import type { AdminUser, ClassManager, DepartmentUnit, InviteLink, PersonId, SchoolUnit, StudyGroup, UserRole } from '#/types/study'

const today = dayKey(new Date())

/** Small deterministic generator (mulberry32) so sample users never shuffle. */
const seeded = (seed: number) => () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
}
const random = seeded(2026)
const pick = <T,>(list: ReadonlyArray<T>) => list[Math.floor(random() * list.length)]

const FIRST = ['Adaeze', 'Bola', 'Chinedu', 'Damilola', 'Emeka', 'Funmi', 'Gbenga', 'Halima', 'Ikenna', 'Joy', 'Kemi', 'Lanre', 'Musa', 'Ngozi', 'Ola', 'Precious', 'Rukayat', 'Segun', 'Temi', 'Uche', 'Victor', 'Yemi', 'Zara', 'Kelechi']
const LAST = ['Adeyemi', 'Bello', 'Chukwu', 'Danjuma', 'Eze', 'Fashola', 'Garba', 'Ibrahim', 'Johnson', 'Okafor', 'Lawal', 'Mohammed', 'Nwosu', 'Obi', 'Okonkwo', 'Salami', 'Usman', 'Yusuf']

const PROGRAMMES: Record<string, Array<{ department: string; programme: string }>> = {
  computing: departments.map((d) => ({ department: d.name, programme: `BSc ${d.name}` })),
  management: [
    { department: 'Accounting', programme: 'BSc Accounting' },
    { department: 'Economics', programme: 'BSc Economics' },
    { department: 'Business Management', programme: 'BSc Business Management' },
  ],
  communication: [
    { department: 'Mass Communication', programme: 'BSc Mass Communication' },
    { department: 'Media Studies', programme: 'BSc Media and Communication' },
  ],
  health: [
    { department: 'Public Health', programme: 'BSc Public Health' },
    { department: 'Nursing', programme: 'BNSc Nursing' },
  ],
  education: [{ department: 'Educational Technology', programme: 'BEd Educational Technology' }],
}

/** Where each department signs up from: one link per department. */
export const initialInvites: Array<InviteLink> = [
  { token: 'soc-ai-26', label: 'AI · 2026 second semester', schoolId: 'computing', department: 'Artificial Intelligence', programme: 'BSc Artificial Intelligence', expiresDay: addDays(today, 30), revokedDay: null, createdBy: 'David O.', createdDay: addDays(today, -40) },
  { token: 'soc-cs-26', label: 'Computer Science cohort', schoolId: 'computing', department: 'Computer Science', programme: 'BSc Computer Science', expiresDay: null, revokedDay: null, createdBy: 'David O.', createdDay: addDays(today, -38) },
  { token: 'msc-acc-26', label: 'Accounting freshers', schoolId: 'management', department: 'Accounting', programme: 'BSc Accounting', expiresDay: addDays(today, 12), revokedDay: null, createdBy: 'David O.', createdDay: addDays(today, -21) },
  { token: 'cms-mc-26', label: 'Mass Comm pilot', schoolId: 'communication', department: 'Mass Communication', programme: 'BSc Mass Communication', expiresDay: addDays(today, -3), revokedDay: null, createdBy: 'David O.', createdDay: addDays(today, -33) },
  { token: 'ahs-ph-26', label: 'Public Health · reps first', schoolId: 'health', department: 'Public Health', programme: 'BSc Public Health', expiresDay: null, revokedDay: addDays(today, -6), createdBy: 'David O.', createdDay: addDays(today, -30) },
]

const tokenFor = (department: string) => initialInvites.find((i) => i.department === department)?.token ?? null

const avatarIds = Object.keys(people).filter((id) => id !== 'you') as Array<PersonId>

/** The class David O. belongs to; the student app shows its courses. */
export const myClass = 'Artificial Intelligence'

const makeUser = (i: number, inMyClass = false): AdminUser => {
  const school = inMyClass ? schools[0] : pick(schools)
  const { department, programme } = inMyClass
    ? { department: myClass, programme: `BSc ${myClass}` }
    : pick(PROGRAMMES[school.id] ?? PROGRAMMES.computing)
  const first = pick(FIRST)
  const last = pick(LAST)
  const joinedAgo = Math.floor(random() * 56)
  const idle = random() < 0.18 ? 8 + Math.floor(random() * 20) : Math.floor(random() * 4)
  const role: UserRole = i % 17 === 0 ? 'course_rep' : 'student'
  return {
    id: `u${i}`,
    name: `${first} ${last}`,
    email: `${first}.${last}${i}@miva.edu.ng`.toLowerCase(),
    avatar: i % 4 === 0 ? people[avatarIds[i % avatarIds.length]].avatar : undefined,
    role,
    schoolId: school.id,
    department,
    programme,
    joinedDay: addDays(today, -joinedAgo),
    lastActiveDay: addDays(today, -Math.min(idle, joinedAgo)),
    streak: idle > 1 ? 0 : Math.floor(random() * 21),
    xp: 200 + Math.floor(random() * 2400),
    weekPct: idle > 7 ? 0 : Math.round(random() * 100) / 100,
    inviteToken: tokenFor(department),
  }
}

export const adminUsers: Array<AdminUser> = [
  {
    id: 'u0',
    name: 'David O.',
    email: 'david.o@miva.edu.ng',
    avatar: people.you.avatar,
    role: 'admin',
    schoolId: 'computing',
    department: 'Artificial Intelligence',
    programme: 'BSc Artificial Intelligence',
    joinedDay: addDays(today, -60),
    lastActiveDay: today,
    streak: 12,
    xp: 1180,
    weekPct: 0.38,
    inviteToken: null,
  },
  ...Array.from({ length: 63 }, (_, i) => makeUser(i + 1)),
  // A full-size class so the Class console's study groups look real.
  ...Array.from({ length: 28 }, (_, i) => makeUser(i + 64, true)),
]

/** Students active each day over the last 14 days (oldest first). */
export const dailyActive: Array<{ day: string; count: number }> = Array.from({ length: 14 }, (_, i) => {
  const day = addDays(today, i - 13)
  const weekend = [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())
  return { day, count: Math.round((weekend ? 24 : 34) + random() * 14 + i * 0.6) }
})

/** Lectures ticked across Quad this week (sample total). */
export const lecturesTickedThisWeek = 912

export const roleLabel: Record<UserRole, string> = { student: 'Student', course_rep: 'Course rep', admin: 'Admin' }

/** Seed schools for the admin: the campus schools. */
export const initialSchools: Array<SchoolUnit> = schools.map((s) => ({
  id: s.id,
  name: s.name,
  createdDay: addDays(today, -90),
}))

/** Seed departments, one per programme above. */
export const initialDepartments: Array<DepartmentUnit> = Object.entries(PROGRAMMES).flatMap(([schoolId, list]) =>
  list.map((p) => ({
    id: `${schoolId}-${p.department.toLowerCase().replaceAll(' ', '-')}`,
    schoolId,
    name: p.department,
    programme: p.programme,
    createdDay: addDays(today, -90),
  })),
)

const departmentsWithUsers = [...new Set(adminUsers.map((u) => u.department))]

/** Seed groups: Study group 1-7 for the AI class, 1-3 for the others. */
export const initialGroups: Array<StudyGroup> = departmentsWithUsers.flatMap((department) =>
  Array.from({ length: department === myClass ? 7 : 3 }, (_, i) => ({
    id: `${department.toLowerCase().replaceAll(' ', '-')}-g${i + 1}`,
    department,
    name: `Study group ${i + 1}`,
    createdBy: 'Class rep',
    createdDay: addDays(today, -45),
  })),
)

/** Seed membership (user id -> group id), round-robin per class; every 9th user has none yet. */
export const initialMembership: Record<string, string> = Object.fromEntries(
  departmentsWithUsers.flatMap((department) => {
    const groups = initialGroups.filter((g) => g.department === department)
    return adminUsers
      .filter((u) => u.department === department)
      .flatMap((u, i) => (i % 9 === 8 ? [] : [[u.id, groups[i % groups.length].id] as const]))
  }),
)

export const initialManagers: Array<ClassManager> = adminUsers
  .filter((u) => u.department === myClass && u.role === 'student')
  .slice(0, 1)
  .map((u) => ({ department: myClass, userId: u.id, addedBy: 'David O.', addedDay: addDays(today, -20) }))

/** David O.'s user id in the sample users. */
export const myUserId = 'u0'
