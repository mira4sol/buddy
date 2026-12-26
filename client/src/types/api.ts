// What the API returns. Days are Lagos day keys ("2026-12-19"); times are ISO strings.

export type ClassRole = 'student' | 'moderator' | 'rep'
export type CalendarStatus = 'upcoming' | 'current' | 'past'

export type AcademicCalendar = {
  id: string
  name: string
  semester: number
  session: string
  startsOn: string
  endsOn: string
  weeks: number
  status: CalendarStatus
  termsCount?: number
}

export type AcademicCalendarInput = {
  name: string
  semester: number
  session: string
  startsOn: string
  endsOn: string
  weeks: number
}

export type University = {
  id: string
  name: string
  emailDomain: string | null
  strictDomain: boolean
  schools: number
  departments: number
  classes: number
  students: number
  calendars: Array<AcademicCalendar>
}

export type UniversityInput = {
  name: string
  emailDomain: string | null
  strictDomain: boolean
}

/** A level and semester of a class; its dates come from the university's academic calendar. */
export type Term = {
  id: string
  calendarId: string
  calendarName: string
  level: number
  semester: number
  session: string
  startsOn: string
  endsOn: string
  weeks: number
  isActive: boolean
  /** 0 before startsOn; otherwise 1..weeks. */
  currentWeek: number
  status: CalendarStatus
}

export type XpSettings = { weekXp: number; assessmentXp: number; dailyLoginXp: number }

export type ClassDetail = XpSettings & {
  id: string
  name: string
  department: string
  programme: string
  school: string
  university: string
  universityId: string
  term: Term | null
}

export type GroupRef = { id: string; name: string }
export type StudyGroup = GroupRef & { members: number }

export type Me = {
  id: string
  name: string
  email: string
  avatar: string | null
  whatsapp: string | null
  isAdmin: boolean
  needsSetup: boolean
  class: (ClassDetail & { role: ClassRole; group: GroupRef | null }) | null
  /** XP this very request earned for opening Buddy today; 0 after the first time. */
  dailyXp: number
  unread: number
  feedNew: number
}

export type Badge = { id: string; name: string; sub: string; earned: boolean }

export type ReaderStars = {
  points: number
  level: number
  title: string
  next: string | null
  pointsToNext: number
  pct: number
  type: string
  typeDetail: string
  factors: Array<{ label: string; detail: string; pct: number }>
}

export type Face = { name: string; avatar: string | null }

export type GroupStanding = { id: string; name: string; xp: number; members: Array<Face>; readToday: number }

export type MyStats = {
  xp: number
  level: number
  levelXp: number
  nextLevelXp: number
  coins: number
  streak: { current: number; best: number }
  activeDays: Array<string>
  lecturesDone: number
  lecturesTotal: number
  weeksDone: number
  weekXp: number
  weekRank: number | null
  rankChange: number
  classSize: number
  stars: ReaderStars
  badges: Array<Badge>
  team: GroupStanding | null
}

export type ProfileCourseWeek = {
  week: number
  title: string | null
  ready: boolean
  lecturesDone: number
  lecturesTotal: number
  done: boolean
  behind: boolean
}

export type ProfileCourseProgress = {
  id: string
  code: string
  title: string
  units: number
  kind: Course['kind']
  lecturesDone: number
  lecturesTotal: number
  assessmentsDone: number
  assessmentsTotal: number
  weeksDone: number
  weeksTotal: number
  behindBy: number
  pct: number
  weeks: Array<ProfileCourseWeek>
}

export type UserProfile = {
  id: string
  name: string
  avatar: string | null
  email: string | null
  whatsapp: string | null
  joinedDay: string
  class: Me['class']
  stats: MyStats | null
  readWeek: number
  courses: Array<ProfileCourseProgress>
}

export type Notification = {
  id: string
  type: 'nudge' | 'reply'
  actor: string
  avatar: string | null
  postId: string | null
  postKind: 'win' | 'note' | null
  read: boolean
  createdAt: string
}

// ---- Courses ----

export type LectureKind = 'video_lecture' | 'interactive_learning' | 'lab' | 'simulation' | 'pdf'

export type Lecture = {
  id: string
  /** null when the week is just its title: the week itself is the one thing to tick. */
  title: string | null
  kind: LectureKind
  /** The lesson on the LMS, the LMS page with the PDF, and the .pdf file itself. */
  url: string | null
  pdfUrl: string | null
  pdfFileUrl: string | null
}

export type Assessment = { id: string; title: string; url: string | null; xp: number | null }

export type CourseWeek = {
  week: number
  /** null until a rep or moderator sets the week up. */
  title: string | null
  /** Its own XP; null uses the class's setting. */
  xp: number | null
  lectures: Array<Lecture>
  assessments: Array<Assessment>
}

export type CourseInfo = { code: string; title: string; units: number; kind: 'CORE' | 'ELECTIVE' }
export type Course = CourseInfo & { id: string; weeks: Array<CourseWeek> }

/** What the week editor sends: items without an id are new. */
export type WeekInput = {
  title: string
  xp: number | null
  lectures: Array<Omit<Lecture, 'id'> & { id?: string }>
  assessments: Array<Omit<Assessment, 'id'> & { id?: string }>
}

/** Item id -> the day it was ticked. */
export type Ticks = Record<string, string>
/** `readWeek`: every course is read up to and including this week; 0 when week 1 isn't finished everywhere. */
export type Progress = { ticks: Ticks; readWeek: number }
export type TickResult = { done: boolean; xp: number; weekDone: boolean }

// ---- Ranks ----

export type BoardSort = 'xp' | 'week'
export type BoardPeriod = 'week' | 'all'

export type RankRow = Face & {
  rank: number
  userId: string
  groupId: string | null
  groupName: string | null
  xp: number
  readWeek: number
  weeksDone: number
  itemsThisWeek: number
  streak: number
  change: number
}

export type StarReader = Face & { userId: string; points: number; level: number; title: string; type: string }
export type QuietClassmate = Face & { userId: string; lastTickDay: string | null; nudgedToday: boolean }

// ---- Feed ----

export type FeedScope = 'class' | 'group'
export type FeedFilter = 'all' | 'notes' | 'questions' | 'resources' | 'wins'
export type PostTag = 'note' | 'question' | 'resource' | 'announcement'

export type Post = {
  id: string
  kind: 'win' | 'note'
  tag: PostTag | null
  pinned: boolean
  authorId: string
  author: string
  avatar: string | null
  authorRole: ClassRole | null
  authorGroup: string | null
  body: string | null
  courseId: string | null
  courseCode: string | null
  courseTitle: string | null
  week: number | null
  weekTitle: string | null
  xp: number | null
  reactions: number
  reacted: boolean
  replies: number
  editedAt: string | null
  createdAt: string
  canEdit: boolean
  canPin: boolean
  canDelete: boolean
}

export type Reply = {
  id: string
  authorId: string
  author: string
  avatar: string | null
  authorRole: ClassRole | null
  authorGroup: string | null
  body: string
  createdAt: string
  canDelete: boolean
}

export type Page<T> = { items: Array<T>; nextCursor: string | null }

export type SearchResults = {
  courses: Array<{ id: string; code: string; title: string }>
  people: Array<Face & { id: string; groupName: string | null }>
  notes: Array<{ id: string; body: string; author: string }>
}

// ---- Class console ----

export type ClassTerm = Term & { courses: number }
export type TermInput = { level: number; calendarId: string }

export type Member = Face & {
  id: string
  email: string
  whatsapp: string | null
  role: ClassRole
  roleSinceDay: string
  groupId: string | null
  groupName: string | null
  joinedDay: string
}

export type InviteKind = 'class' | 'admin'
export type InviteStatus = 'active' | 'used' | 'expired' | 'revoked'

/** Sign-ups open on a class or admin link: /join/:token. */
export type InviteLink = {
  id: string
  token: string
  kind: InviteKind
  label: string
  email: string | null
  classId: string | null
  className: string | null
  department: string | null
  programme: string | null
  expiresOn: string | null
  createdBy: string | null
  uses: number
  status: InviteStatus
  revokedDay: string | null
  createdDay: string
}

export type InvitePreview =
  | {
      kind: 'admin'
      label: string
      expiresOn: string | null
      status: InviteStatus
    }
  | {
      kind: 'class'
      label: string
      expiresOn: string | null
      className: string
      department: string
      programme: string
      school: string
      university: string
      emailDomain: string | null
      strictDomain: boolean
      status: InviteStatus
    }

// ---- Admin ----

export type ClassSummary = {
  id: string
  name: string
  level: number | null
  semester: number | null
  session: string | null
  startsOn: string | null
  endsOn: string | null
  students: number
  groups: number
  courses: number
}
export type DepartmentNode = { id: string; name: string; programme: string; classes: Array<ClassSummary> }
export type SchoolNode = { id: string; name: string; universityId: string; university: string; departments: Array<DepartmentNode> }

export type AdminUser = Face & {
  id: string
  email: string
  whatsapp: string | null
  isAdmin: boolean
  role: ClassRole | null
  classId: string | null
  className: string | null
  department: string | null
  schoolId: string | null
  school: string | null
  groupId: string | null
  groupName: string | null
  joinedDay: string
  joinedAt: string
  lastActiveDay: string | null
  xp: number
  /** Share of this teaching week's lectures ticked, 0..1. */
  weekPct: number
  streak: number
}

export type AdminOverview = {
  users: number
  newThisWeek: number
  activeToday: number
  activeThisWeek: number
  lecturesThisWeek: number
  averageWeekPct: number
  daily: Array<{ day: string; students: number }>
  signups: Array<{ from: string; to: string; users: number }>
  schools: Array<{ id: string; name: string; students: number; active: number; weekPct: number }>
  recent: Array<Face & { id: string; department: string | null; school: string | null; joinedDay: string; joinedAt: string }>
  liveInvites: Array<InviteLink>
}
