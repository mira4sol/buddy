import type { ClassRole, CourseInfo, Term } from '#/types/api'

/** "MIVA-AIT 110" -> "AIT 110". */
export const shortCode = (code: string) => code.replace('MIVA-', '')

/** "MIVA-AIT 110" -> "AIT": the subject part of the code. */
export const subjectCode = (code: string) => shortCode(code).split(' ')[0]

const ordinal: Record<number, string> = { 1: 'first', 2: 'second' }

type TermName = Pick<Term, 'level' | 'semester'>
/** "100L second semester" */
export const termName = ({ level, semester }: TermName) => `${level}L ${ordinal[semester] ?? semester} semester`

/** "1 week", "3 weeks" */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export const roleLabel: Record<ClassRole, string> = { student: 'Student', moderator: 'Moderator', rep: 'Class rep' }
export const courseKindLabel: Record<CourseInfo['kind'], string> = { CORE: 'Core', ELECTIVE: 'Elective' }

export const firstName = (name: string) => name.split(' ')[0]
