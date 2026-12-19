import type { PersonId } from '#/types/study'

// Name tags over room.jpg, as % of the photo so they stay on each reader.
export type RoomTag = {
  who: PersonId
  label: string
  detail: string
  left: string
  top: string
  talking?: boolean
  you?: boolean
}

export const roomTags: Array<RoomTag> = [
  { who: 'amara', label: 'Amara', detail: 'Statistics · talking', left: '27.1%', top: '21.3%', talking: true },
  { who: 'chidi', label: 'Chidi', detail: 'Physics · 1 h 05', left: '46.3%', top: '31.1%' },
  { who: 'you', label: 'You', detail: 'sitting down', left: '18%', top: '42.4%', you: true },
  { who: 'zainab', label: 'Zainab', detail: 'Statistics · 38 min', left: '73%', top: '23.9%' },
  { who: 'ifeoma', label: 'Ifeoma', detail: 'Maths · 12 min', left: '62.8%', top: '52.2%' },
]
