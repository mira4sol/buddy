export type PersonId =
  | 'you'
  | 'tobi'
  | 'amara'
  | 'ibrahim'
  | 'zainab'
  | 'chidi'
  | 'ifeoma'

export type Person = { name: string; full: string; avatar: string }

export type School = {
  id: string
  name: string
  here: number
  pct: number
  yours?: boolean
}

export type Department = {
  id: string
  name: string
  here: number
  pct: number
  readers: Array<PersonId>
  yours?: boolean
}

export type CourseAtTables = { name: string; atTables: number }

export type CourseProgress = {
  name: string
  pct: number
  sub: string
  behind?: boolean
}

export type Leader = {
  rank: number
  who: PersonId
  xp: number
  sub: string
}

export type RankRow = {
  rank: number
  name: string
  who?: PersonId
  department: string
  items: number
  streak: number
  xp: number
  change: number
  you?: boolean
}

export type BehindStudent = {
  rank: number
  who: PersonId
  name: string
  sub: string
  action: 'Nudge' | 'Read with'
}

export type StarReader = {
  who: PersonId
  stars: number
  title: string
  type: string
}

export type StarFactor = { label: string; detail: string; pct: number }

export type BadgeId = 'owl' | 'fire' | 'book' | 'trophy' | 'rocket' | 'radio'

export type Badge = { id: BadgeId; name: string; sub: string; earned: boolean }

export type FeedPost =
  | {
      id: number
      kind: 'win'
      who: PersonId
      meta: string
      text: string
      xp: number
      react: [string, number]
      replies: number
    }
  | {
      id: number
      kind: 'voice'
      who: PersonId
      meta: string
      text: string
      secs: number
      react: [string, number]
      replies: number
    }
  | {
      id: number
      kind: 'note'
      who: PersonId
      meta: string
      text: string
      lines: Array<string>
      react: [string, number]
      replies: number
    }

export type VoiceNote = {
  id: string
  who: PersonId
  text: string
  secs: number
  when: string
}

export type TableMember = {
  who: PersonId
  sub: string
  status: string
  talking?: boolean
}

export type ReadingTable = {
  name: string
  seats: string
  course: string
  readers: Array<PersonId>
}

export type RanksBoard = 'lms' | 'stars'

export type Toast = {
  title: string
  sub?: string
  badge?: string
  /** One button on the toast, e.g. Undo. Pressing it also closes the toast. */
  action?: { label: string; onClick: () => void }
}

export type Course = {
  id: string
  code: string
  title: string
  units: number
  kind: 'CORE' | 'ELECTIVE'
  /** One entry per teaching week, week 1 first. */
  weeks: Array<CourseWeek>
}

/** How the LMS teaches an item; decides the icon on its main link. */
export type LectureKind = 'video_lecture' | 'interactive_learning'

/**
 * Optional LMS links on a lecture (or on a week that has no lectures).
 * Field names match the LMS sync payload.
 */
export type LectureLinks = {
  /** The lecture itself on the LMS (video or interactive page). */
  url?: string | null
  /** The LMS page that shows the PDF. */
  pdf_url?: string | null
  /** The .pdf file itself, shown in a pop-up on Quad. */
  pdf_file_url?: string | null
}

export type Lecture = LectureLinks & {
  title: string
  kind: LectureKind
}

/**
 * A test or assignment that comes after a week's lectures (usually after
 * weeks 4 and 9). Ticked on its own; it does not count toward the week.
 */
export type Assessment = {
  title: string
  /** The quiz or assignment on the LMS. */
  url?: string | null
}

export type CourseWeek = LectureLinks & {
  /** The week's theme, e.g. "Capacitors". */
  title: string
  /** Kind of the week's own link, when it has no lectures. */
  kind?: LectureKind
  /** Its lectures, in order; empty when the week is just a title (and links). */
  lectures: Array<Lecture>
  /** The assessment taken after this week, if any. */
  assessment?: Assessment | null
}

/** Lecture key ("5.2" = week 5, lecture 2) -> the Lagos day key it was ticked. */
export type CourseDoneLectures = Record<string, string>

/** Week number -> the Lagos day key its last lecture was ticked. */
export type CourseDoneWeeks = Record<number, string>

// ---- Admin ----

export type UserRole = 'student' | 'course_rep' | 'admin'

export type AdminUser = {
  id: string
  name: string
  email: string
  avatar?: string
  role: UserRole
  schoolId: string
  department: string
  programme: string
  /** Lagos day keys. */
  joinedDay: string
  lastActiveDay: string
  streak: number
  xp: number
  /** Share of this week's lectures ticked, 0..1. */
  weekPct: number
  /** The invite link the account was created with. */
  inviteToken: string | null
}

/** A sign-up link: /join/:token. Uses and status are derived, not stored. */
export type InviteLink = {
  token: string
  label: string
  schoolId: string
  department: string
  programme: string
  /** Lagos day keys; null = never expires / not revoked. */
  expiresDay: string | null
  revokedDay: string | null
  createdBy: string
  createdDay: string
}

export type InviteStatus = 'active' | 'expired' | 'revoked'

/** A school as the admin manages it (campus figures live elsewhere). */
export type SchoolUnit = {
  id: string
  name: string
  createdDay: string
}

/** A department: one class per semester; its name is how classes, users and invites refer to it. */
export type DepartmentUnit = {
  id: string
  schoolId: string
  name: string
  /** The degree its students take, e.g. "BSc Artificial Intelligence". */
  programme: string
  createdDay: string
}

/**
 * A class's study group ("Study group 3"). It is the student's team: ranks,
 * team matches and the team card all use it. A class is one department's
 * students this semester.
 */
export type StudyGroup = {
  id: string
  department: string
  name: string
  createdBy: string
  createdDay: string
}

/** Class reps come from the user's role; managers are appointed per class. */
export type ClassManager = {
  department: string
  userId: string
  addedBy: string
  addedDay: string
}
