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

export type Toast = { title: string; sub?: string; badge?: string }
