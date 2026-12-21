import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

// Names are snake_cased by `casing: 'snake_case'` (db/index.ts and drizzle.config.ts).

const citext = customType<{ data: string }>({ dataType: () => 'citext' })
const id = () => uuid().primaryKey().defaultRandom()
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow()

export const classRole = pgEnum('class_role', ['student', 'moderator', 'rep'])
export const inviteKind = pgEnum('invite_kind', ['class', 'admin'])
export const courseKind = pgEnum('course_kind', ['CORE', 'ELECTIVE'])
export const itemType = pgEnum('item_type', ['lecture', 'assessment'])
export const lectureKind = pgEnum('lecture_kind', [
  'video_lecture',
  'interactive_learning',
  'lab',
  'simulation',
  'pdf',
])
export const xpKind = pgEnum('xp_kind', ['week', 'assessment', 'daily_login'])
export const postKind = pgEnum('post_kind', ['win', 'note'])
export const postTag = pgEnum('post_tag', ['note', 'question', 'resource', 'announcement'])
export const notificationType = pgEnum('notification_type', ['nudge', 'reply'])

// ---- Academic: university -> school -> department -> class -> term ----

export const universities = pgTable(
  'universities',
  {
    id: id(),
    name: text().notNull().unique(),
    /** Lowercase email domain without "@", e.g. "miva.edu.ng". Required when strictDomain is true. */
    emailDomain: text(),
    /** When true, signing up or signing in to a class in this university requires a verified account on emailDomain. */
    strictDomain: boolean().notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      'universities_strict_domain',
      sql`not ${t.strictDomain} or (${t.emailDomain} is not null and length(trim(${t.emailDomain})) > 0)`
    ),
    check(
      'universities_email_domain_format',
      sql`${t.emailDomain} is null or (${t.emailDomain} = lower(${t.emailDomain}) and position('@' in ${t.emailDomain}) = 0)`
    ),
  ]
)

/** A university-wide semester calendar window that every school, department and class follows. */
export const academicCalendars = pgTable(
  'academic_calendars',
  {
    id: id(),
    universityId: uuid()
      .notNull()
      .references(() => universities.id, { onDelete: 'cascade' }),
    /** Human label, e.g. "2026/2027 Second Semester". */
    name: text().notNull(),
    /** 1 = first semester, 2 = second. */
    semester: smallint().notNull(),
    /** "2026/2027" */
    session: text().notNull(),
    /** First day of teaching week 1 (Lagos calendar day). */
    startsOn: date({ mode: 'string' }).notNull(),
    /** Last day of the semester window (Lagos calendar day). */
    endsOn: date({ mode: 'string' }).notNull(),
    weeks: smallint().notNull().default(12),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.universityId),
    unique().on(t.universityId, t.semester, t.session),
    check('academic_calendars_semester', sql`${t.semester} in (1, 2)`),
    check('academic_calendars_weeks', sql`${t.weeks} between 1 and 20`),
    check('academic_calendars_dates', sql`${t.endsOn} > ${t.startsOn}`),
  ]
)

export const schools = pgTable(
  'schools',
  {
    id: id(),
    universityId: uuid()
      .notNull()
      .references(() => universities.id),
    name: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.universityId, t.name)]
)

export const departments = pgTable(
  'departments',
  {
    id: id(),
    schoolId: uuid()
      .notNull()
      .references(() => schools.id),
    name: text().notNull(),
    /** The degree its students take, e.g. "BSc Artificial Intelligence". */
    programme: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.schoolId, t.name)]
)

/** One set of students moving through a department together ("May 2026 cohort"). */
export const classes = pgTable(
  'classes',
  {
    id: id(),
    departmentId: uuid()
      .notNull()
      .references(() => departments.id),
    name: text().notNull(),
    /** XP for finishing a week / an assessment, unless the week or assessment sets its own. */
    weekXp: integer().notNull().default(50),
    assessmentXp: integer().notNull().default(100),
    dailyLoginXp: integer().notNull().default(5),
    createdAt: createdAt(),
  },
  (t) => [
    unique().on(t.departmentId, t.name),
    check('classes_xp_range', sql`least(${t.weekXp}, ${t.assessmentXp}, ${t.dailyLoginXp}) >= 0`),
  ]
)

/** A class's level attached to a university academic calendar. At most one is active; it decides the courses shown. */
export const classTerms = pgTable(
  'class_terms',
  {
    id: id(),
    classId: uuid()
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    calendarId: uuid()
      .notNull()
      .references(() => academicCalendars.id),
    /** 100, 200, ... */
    level: smallint().notNull(),
    isActive: boolean().notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.calendarId),
    unique().on(t.classId, t.calendarId),
    uniqueIndex('one_active_term_per_class').on(t.classId).where(sql`${t.isActive}`),
    check('class_terms_level', sql`${t.level} between 100 and 900 and ${t.level} % 100 = 0`),
  ]
)

// ---- People ----

export const users = pgTable('users', {
  id: id(),
  /** Google's permanent account id; null until a seeded account first signs in. */
  googleSub: text().unique(),
  email: citext().notNull().unique(),
  fullName: text().notNull(),
  avatarUrl: text(),
  /** E.164, e.g. "+2348031234567". Null until the setup page is done. */
  whatsapp: text(),
  /** App admin: runs every class and sets class reps. */
  isAdmin: boolean().notNull().default(false),
  createdAt: createdAt(),
})

/** One signed-in device. The JWT cookie names this row, so signing out really ends it. */
export const sessions = pgTable(
  'sessions',
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    userAgent: text(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.userId)]
)

/** "Study group 3": the student's team. */
export const studyGroups = pgTable(
  'study_groups',
  {
    id: id(),
    classId: uuid()
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique().on(t.classId, t.name),
    // Target of class_members' composite key: a member's group is always in their class.
    unique('study_groups_id_class_key').on(t.id, t.classId),
  ]
)

export const inviteLinks = pgTable(
  'invite_links',
  {
    id: id(),
    /** /join/:token */
    token: text().notNull().unique(),
    kind: inviteKind().notNull().default('class'),
    /** Present on class invites; null on standalone app admin invites. */
    classId: uuid().references(() => classes.id, { onDelete: 'cascade' }),
    /** Present on admin invites: locks the invite to this exact Google email. */
    email: citext(),
    label: text().notNull(),
    /** Last Lagos day it works; null = never expires. */
    expiresOn: date({ mode: 'string' }),
    /** Set atomically when a single-use admin invite is claimed; always null on class invites. */
    usedAt: timestamp({ withTimezone: true }),
    revokedAt: timestamp({ withTimezone: true }),
    createdBy: uuid().references(() => users.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.classId),
    index().on(t.email),
    check(
      'invite_links_shape',
      sql`(${t.kind} = 'class' and ${t.classId} is not null and ${t.email} is null and ${t.usedAt} is null) or (${t.kind} = 'admin' and ${t.classId} is null and ${t.email} is not null)`
    ),
  ]
)

/** A user's one class, their role in it and their study group. */
export const classMembers = pgTable(
  'class_members',
  {
    userId: uuid()
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    classId: uuid()
      .notNull()
      .references(() => classes.id),
    role: classRole().notNull().default('student'),
    roleSince: timestamp({ withTimezone: true }).notNull().defaultNow(),
    studyGroupId: uuid(),
    /** The link they signed up with. */
    inviteLinkId: uuid().references(() => inviteLinks.id, { onDelete: 'set null' }),
    feedSeenAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    joinedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index().on(t.classId),
    index().on(t.studyGroupId),
    foreignKey({
      name: 'class_members_group_in_class_fk',
      columns: [t.studyGroupId, t.classId],
      foreignColumns: [studyGroups.id, studyGroups.classId],
    }),
  ]
)

// ---- Courses ----

export const courses = pgTable(
  'courses',
  {
    id: id(),
    termId: uuid()
      .notNull()
      .references(() => classTerms.id, { onDelete: 'cascade' }),
    code: text().notNull(),
    title: text().notNull(),
    units: smallint().notNull(),
    kind: courseKind().notNull().default('CORE'),
    createdAt: createdAt(),
  },
  (t) => [unique().on(t.termId, t.code), check('courses_units', sql`${t.units} between 1 and 6`)]
)

export const courseWeeks = pgTable(
  'course_weeks',
  {
    id: id(),
    courseId: uuid()
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    week: smallint().notNull(),
    /** Null until a rep or moderator names it; a week without a title can't be ticked yet. */
    title: text(),
    /** XP for finishing this week; null = the class default. */
    xp: integer(),
  },
  (t) => [unique().on(t.courseId, t.week), check('course_weeks_xp', sql`${t.xp} >= 0`)]
)

/**
 * What a student ticks: lectures, and the assessments taken after the week.
 * A week without separate lectures has one lecture with a null title: the week itself.
 */
export const weekItems = pgTable(
  'week_items',
  {
    id: id(),
    weekId: uuid()
      .notNull()
      .references(() => courseWeeks.id, { onDelete: 'cascade' }),
    type: itemType().notNull(),
    position: smallint().notNull(),
    title: text(),
    /** How the LMS teaches a lecture; null on assessments. */
    kind: lectureKind(),
    /** The lecture, quiz or assignment on the LMS. */
    url: text(),
    /** The LMS page that shows the PDF. */
    pdfUrl: text(),
    /** The .pdf file itself. */
    pdfFileUrl: text(),
    /** XP for an assessment; null = the class default. Always null on lectures. */
    xp: integer(),
  },
  (t) => [
    index().on(t.weekId),
    check(
      'week_items_shape',
      sql`case ${t.type} when 'lecture' then ${t.kind} is not null and ${t.xp} is null else ${t.kind} is null and ${t.title} is not null end`
    ),
    check('week_items_xp', sql`${t.xp} >= 0`),
  ]
)

/** A row = ticked done. */
export const itemTicks = pgTable(
  'item_ticks',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    itemId: uuid()
      .notNull()
      .references(() => weekItems.id, { onDelete: 'cascade' }),
    completedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.itemId] }), index().on(t.itemId)]
)

// ---- XP ----

/**
 * The XP ledger; totals are summed on read. The amount is kept as it was when
 * earned, so changing a week's XP later never rewrites history. The
 * `daily_login` row of a day doubles as "opened Quad that day".
 */
export const xpEvents = pgTable(
  'xp_events',
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: xpKind().notNull(),
    xp: integer().notNull(),
    /** The Lagos calendar day it was earned. */
    day: date({ mode: 'string' }).notNull(),
    weekId: uuid().references(() => courseWeeks.id, { onDelete: 'set null' }),
    itemId: uuid().references(() => weekItems.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.userId, t.day),
    // Never awarded twice.
    uniqueIndex('xp_once_per_week').on(t.userId, t.weekId).where(sql`${t.kind} = 'week'`),
    uniqueIndex('xp_once_per_item').on(t.userId, t.itemId).where(sql`${t.kind} = 'assessment'`),
    uniqueIndex('xp_once_per_day').on(t.userId, t.day).where(sql`${t.kind} = 'daily_login'`),
  ]
)

// ---- Feed and notifications ----

export const posts = pgTable(
  'posts',
  {
    id: id(),
    classId: uuid()
      .notNull()
      .references(() => classes.id, { onDelete: 'cascade' }),
    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: postKind().notNull(),
    /** Note category; null on automatic wins. */
    tag: postTag(),
    /** Optional course tagged on a note; null on wins (whose course comes from weekId). */
    courseId: uuid().references(() => courses.id, { onDelete: 'set null' }),
    /** A note's text; null on wins, whose text comes from the week. */
    body: text(),
    /** The finished week behind an automatic win post. */
    weekId: uuid().references(() => courseWeeks.id, { onDelete: 'cascade' }),
    /** Non-null when a rep, moderator or admin pinned this note to the top of the feed. */
    pinnedAt: timestamp({ withTimezone: true }),
    /** Non-null once the author edits the note. */
    editedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.classId, t.createdAt.desc()),
    index().on(t.courseId),
    unique().on(t.authorId, t.weekId),
    check(
      'posts_shape',
      sql`case ${t.kind} when 'win' then ${t.weekId} is not null and ${t.body} is null and ${t.tag} is null and ${t.courseId} is null and ${t.pinnedAt} is null and ${t.editedAt} is null else ${t.weekId} is null and ${t.body} is not null and ${t.tag} is not null end`
    ),
  ]
)

export const postReactions = pgTable(
  'post_reactions',
  {
    postId: uuid()
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] })]
)

export const postReplies = pgTable(
  'post_replies',
  {
    id: id(),
    postId: uuid()
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.postId, t.createdAt)]
)

export const notifications = pgTable(
  'notifications',
  {
    id: id(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    actorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: notificationType().notNull(),
    /** The post replied to. */
    postId: uuid().references(() => posts.id, { onDelete: 'cascade' }),
    /** Lagos day it was sent. */
    day: date({ mode: 'string' }).notNull(),
    readAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.userId, t.createdAt.desc()),
    uniqueIndex('one_nudge_per_pair_per_day')
      .on(t.actorId, t.userId, t.day)
      .where(sql`${t.type} = 'nudge'`),
  ]
)

// ---- Relations (for db.query) ----

export const coursesRelations = relations(courses, ({ one, many }) => ({
  term: one(classTerms, { fields: [courses.termId], references: [classTerms.id] }),
  weeks: many(courseWeeks),
}))

export const courseWeeksRelations = relations(courseWeeks, ({ one, many }) => ({
  course: one(courses, { fields: [courseWeeks.courseId], references: [courses.id] }),
  items: many(weekItems),
}))

export const weekItemsRelations = relations(weekItems, ({ one }) => ({
  week: one(courseWeeks, { fields: [weekItems.weekId], references: [courseWeeks.id] }),
}))

export type ClassRole = (typeof classRole.enumValues)[number]
export type InviteKind = (typeof inviteKind.enumValues)[number]
export type PostTag = (typeof postTag.enumValues)[number]
