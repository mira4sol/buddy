// Sample data for the UI until the API is wired up. Every screen reads from
// here, so each fact (a count, a name, a percentage) lives in one place.
import type {
  Badge,
  BehindStudent,
  CourseAtTables,
  CourseProgress,
  Department,
  FeedPost,
  Leader,
  Person,
  PersonId,
  RankRow,
  ReadingTable,
  School,
  StarFactor,
  StarReader,
  TableMember,
  UserRole,
  VoiceNote,
} from '#/types/study'

export const img = (file: string) => `/img/${file}`

export const people: Record<PersonId, Person> = {
  you: { name: 'You', full: 'David O.', avatar: img('av_you.jpg') },
  tobi: { name: 'Tobi A.', full: 'Tobi A.', avatar: img('av_tobi.jpg') },
  amara: { name: 'Amara O.', full: 'Amara O.', avatar: img('av_amara.jpg') },
  ibrahim: {
    name: 'Ibrahim B.',
    full: 'Ibrahim B.',
    avatar: img('av_ibrahim.jpg'),
  },
  zainab: {
    name: 'Zainab M.',
    full: 'Zainab M.',
    avatar: img('av_zainab.jpg'),
  },
  chidi: { name: 'Chidi E.', full: 'Chidi E.', avatar: img('av_chidi.jpg') },
  ifeoma: {
    name: 'Ifeoma N.',
    full: 'Ifeoma N.',
    avatar: img('av_ifeoma.jpg'),
  },
}

export const person = (id: PersonId) => people[id]
export const firstName = (id: PersonId) => people[id].name.split(' ')[0]
export const avatars = (ids: Array<PersonId>) =>
  ids.map((id) => people[id].avatar)

export const me = {
  name: 'David O.',
  firstName: 'David',
  programme: 'BSc Artificial Intelligence',
  level: 7,
  nextLevelXp: 1500,
  // Starting balances for the sample session (the store changes them live).
  xp: 1180,
  coins: 1240,
  rank: 12,
  streakDays: 12,
  libraryHours: 46,
  weekXpBase: 640,
  /** Admins see the Admin console link and can open /admin. */
  role: 'admin' as UserRole,
}

export const team = {
  name: 'No Excuses Club',
  reading: 4,
  size: 7,
  table: 'Table 4',
  readers: ['amara', 'chidi', 'zainab', 'ifeoma'] satisfies Array<PersonId>,
}

export const campus = {
  onCampus: 319,
  libraryReading: 38,
  feedNew: 5,
}

export const schools: Array<School> = [
  { id: 'computing', name: 'School of Computing', here: 112, pct: 0.42, yours: true },
  { id: 'management', name: 'Management and Social Sciences', here: 96, pct: 0.39 },
  { id: 'communication', name: 'Communication and Media Studies', here: 41, pct: 0.36 },
  { id: 'health', name: 'Allied Health Sciences', here: 58, pct: 0.47 },
  { id: 'education', name: 'Education', here: 12, pct: 0.31 },
]

export const yourSchool = {
  name: 'School of Computing',
  departments: 6,
  here: 112,
  openUntil: 'midnight',
  boardPlace: '2nd of 5 schools',
}

export const departments: Array<Department> = [
  { id: 'ai', name: 'Artificial Intelligence', here: 18, pct: 0.42, yours: true, readers: ['amara', 'chidi', 'zainab'] },
  { id: 'cs', name: 'Computer Science', here: 31, pct: 0.47, readers: ['tobi', 'ifeoma', 'ibrahim'] },
  { id: 'cyber', name: 'Cybersecurity', here: 22, pct: 0.39, readers: ['ibrahim', 'chidi', 'amara'] },
  { id: 'data', name: 'Data Science', here: 14, pct: 0.44, readers: ['zainab', 'tobi', 'ifeoma'] },
  { id: 'se', name: 'Software Engineering', here: 17, pct: 0.36, readers: ['chidi', 'tobi', 'zainab'] },
  { id: 'it', name: 'Information Technology', here: 10, pct: 0.33, readers: ['ifeoma', 'amara', 'chidi'] },
]

export const yourDepartment = {
  name: 'Artificial Intelligence',
  coursematesHere: 18,
  room: 'AI reading room',
  reading: 11,
  tablesFree: 3,
}

export const coursesAtTables: Array<CourseAtTables> = [
  { name: 'Descriptive Statistics', atTables: 4 },
  { name: 'Introduction to Computing Science', atTables: 3 },
  { name: 'Elementary Mathematics I', atTables: 2 },
  { name: 'Technical Certification in AI I', atTables: 2 },
]

export const upNext = {
  course: 'Descriptive Statistics',
  week: 5,
  topic: 'Measures of dispersion',
  itemsLeft: 3,
  pct: 0.44,
  pctAfterMark: 0.5,
}

export const reading = {
  title: 'Week 5 · Variance and standard deviation',
  shortTitle: 'Week 5 · Variance and std. deviation',
  markedTitle: 'Week 5: Variance',
  page: 14,
  pages: 22,
  xp: 20,
  coins: 2,
}

export const readingTable = {
  name: 'Table 4',
  course: 'Descriptive Statistics',
  seated: 5,
  seats: 6,
  focusStartSecs: 2538,
  focusTargetSecs: 45 * 60,
}

export const tableMembers: Array<TableMember> = [
  { who: 'amara', sub: 'Week 5 · Variance', status: 'talking', talking: true },
  { who: 'zainab', sub: 'Week 4 formula sheet', status: '38 min' },
  { who: 'chidi', sub: 'General Physics I', status: '1 h 05' },
  { who: 'ifeoma', sub: 'Elementary Maths I', status: '12 min' },
  { who: 'you', sub: 'Week 5 · Variance', status: 'sitting down' },
]

export const initialVoiceNotes: Array<VoiceNote> = [
  { id: 'v1', who: 'amara', text: 'Who has the Week 4 formula sheet?', secs: 6, when: '2 min ago' },
  { id: 'v2', who: 'zainab', text: 'Shared it in the feed, check notes', secs: 4, when: '1 min ago' },
]

export const weeklyTop: Array<Leader> = [
  { rank: 1, who: 'amara', xp: 2340, sub: 'Statistics · 46 items' },
  { rank: 2, who: 'ibrahim', xp: 2180, sub: 'Data Science · 43 items' },
  { rank: 3, who: 'zainab', xp: 1960, sub: 'Computing · 40 items' },
  { rank: 4, who: 'chidi', xp: 1720, sub: 'Computing · 41 items' },
  { rank: 5, who: 'ifeoma', xp: 1610, sub: 'Statistics · 37 items' },
]

export const ranksMeta = {
  week: 'Week of 7–13 December',
  studentsRanked: 4812,
  weekItemsDone: 29,
  rankUp: 3,
}

export const rankRows: Array<RankRow> = [
  { rank: 4, name: 'Chidi E.', who: 'chidi', department: 'Computer Science', items: 41, streak: 9, xp: 1720, change: 2 },
  { rank: 5, name: 'Ifeoma N.', who: 'ifeoma', department: 'Data Science', items: 37, streak: 15, xp: 1610, change: -1 },
  { rank: 6, name: 'Tobi A.', who: 'tobi', department: 'Software Engineering', items: 35, streak: 4, xp: 1540, change: 5 },
  { rank: 7, name: 'Kemi A.', department: 'Public Health', items: 34, streak: 21, xp: 1505, change: 0 },
  { rank: 8, name: 'Uche O.', department: 'Accounting', items: 33, streak: 6, xp: 1470, change: -2 },
  { rank: 9, name: 'Bola T.', department: 'Mass Communication', items: 31, streak: 3, xp: 1402, change: 1 },
  { rank: 12, name: 'You · David O.', who: 'you', department: 'Artificial Intelligence', items: 29, streak: 12, xp: 1180, change: 3, you: true },
  { rank: 13, name: 'Sade E.', department: 'Nursing Science', items: 28, streak: 2, xp: 1166, change: -1 },
]

export const behind: Array<BehindStudent> = [
  { rank: 418, who: 'tobi', name: 'Kelechi A.', sub: 'Last LMS tick 6 days ago', action: 'Nudge' },
  { rank: 419, who: 'ibrahim', name: 'Funke O.', sub: 'Last LMS tick 9 days ago', action: 'Read with' },
  { rank: 421, who: 'chidi', name: 'Tunde I.', sub: 'Last LMS tick 5 days ago', action: 'Nudge' },
]

export const teamBattle = {
  ends: 'Ends Sunday',
  goalXp: 13500,
  prize: 'Winning team gets 200 coins each',
  teams: [
    { name: 'No Excuses Club', xp: 8940, yours: true },
    { name: 'Late Night Readers', xp: 7020, yours: false },
  ],
}

export const starLevels = ['Fresher', 'Reader', 'Scholar', 'Bookworm', 'Legend']

export const yourStars = {
  level: 3,
  title: 'Scholar',
  next: 'Bookworm',
  pointsToNext: 640,
  pct: 0.62,
  type: 'Night Owl',
  typeDetail: 'Most of your reading is after 10 pm',
}

export const starReaders: Array<StarReader> = [
  { who: 'ibrahim', stars: 5, title: 'Legend', type: 'Marathon Reader' },
  { who: 'amara', stars: 4, title: 'Bookworm', type: 'Night Owl' },
  { who: 'zainab', stars: 4, title: 'Bookworm', type: 'Re-reader' },
  { who: 'you', stars: 3, title: 'Scholar', type: 'Night Owl' },
  { who: 'chidi', stars: 3, title: 'Scholar', type: 'Early Bird' },
]

export const starFactors: Array<StarFactor> = [
  { label: 'Reading time per day', detail: '1 h 42 min average', pct: 0.68 },
  { label: 'Course progress', detail: '38% of the semester', pct: 0.38 },
  { label: 'Re-reads', detail: '7 materials read twice', pct: 0.47 },
  { label: 'Days read per week', detail: '5 of 7', pct: 0.71 },
  { label: 'Focused sessions', detail: '23 this semester', pct: 0.55 },
]

export const badges: Array<Badge> = [
  { id: 'owl', name: 'Night Owl', sub: 'Read after 10 pm', earned: true },
  { id: 'fire', name: 'On Fire', sub: '7-day streak', earned: true },
  { id: 'book', name: 'Bookworm', sub: '50 items done', earned: true },
  { id: 'trophy', name: 'Top 10', sub: 'Weekly top 10', earned: false },
  { id: 'rocket', name: 'Lift-off', sub: 'First week', earned: true },
  { id: 'radio', name: 'Walkie Pro', sub: '100 voice notes', earned: false },
]

export const badgeImage = (id: Badge['id']) => img(`badge_${id}.jpg`)

export const semester = {
  name: 'First semester',
  totalItems: 326,
  doneItems: 124,
  courses: 10,
  pace: 'On pace for week 6',
  synced: '2 min ago',
}

export const courseProgress: Array<CourseProgress> = [
  { name: 'Communication Skills in English', pct: 0.7, sub: 'Week 6 · 2 left this week' },
  { name: 'Introduction to Computing Science', pct: 0.61, sub: 'Week 5 · 3 left this week' },
  { name: 'Elementary Mathematics I', pct: 0.52, sub: 'Week 5 · 4 left this week' },
  { name: 'Descriptive Statistics', pct: 0.44, sub: 'Week 5 · 3 left this week' },
  { name: 'General Physics I', pct: 0.31, sub: 'Week 4 · behind by 1 week', behind: true },
]

export const feedPosts: Array<FeedPost> = [
  {
    id: 1,
    kind: 'win',
    who: 'amara',
    meta: 'Descriptive Statistics · 12 min ago',
    text: 'Finished Week 5 on the LMS and kept a 21-day streak',
    xp: 20,
    react: ['Well done', 15],
    replies: 3,
  },
  {
    id: 2,
    kind: 'voice',
    who: 'chidi',
    meta: 'General Physics I · 25 min ago',
    text: 'Variance and standard deviation, explained in 18 seconds',
    secs: 18,
    react: ['Listened', 32],
    replies: 5,
  },
  {
    id: 3,
    kind: 'note',
    who: 'zainab',
    meta: 'Descriptive Statistics · 1 h ago',
    text: 'Week 4 formulas, one page. Save it before the quiz on Friday.',
    lines: [
      'Mean x̄ = Σx / n',
      'Variance s² = Σ(x − x̄)² / (n − 1)',
      'Standard deviation s = √s²',
    ],
    react: ['Saved', 21],
    replies: 2,
  },
]

export const readingTogether: Array<ReadingTable> = [
  { name: 'Table 4', seats: '5 of 6', course: 'Descriptive Statistics', readers: ['amara', 'zainab', 'chidi'] },
  { name: 'Table 2', seats: '3 of 6', course: 'Intro to Computing Science', readers: ['tobi', 'ifeoma'] },
  { name: 'Table 7', seats: '2 of 6', course: 'Elementary Mathematics I', readers: ['ibrahim'] },
]

export const feedFilters = ['Everyone', 'My department', 'My team']
