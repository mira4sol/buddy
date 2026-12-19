import type { RanksBoard } from '#/types/study'

export const boardOptions = [
  { value: 'lms', label: 'LMS progress' },
  { value: 'stars', label: 'Reader stars' },
] as const satisfies ReadonlyArray<{ value: RanksBoard; label: string }>
