import { create } from 'zustand'
import { initialVoiceNotes, me, reading } from '#/lib/sample-data'
import type { RanksBoard, VoiceNote } from '#/types/study'

type StudyState = {
  xp: number
  coins: number
  rank: number
  marked: boolean
  board: RanksBoard
  nudged: Record<number, boolean>
  reacted: Record<number, boolean>
  voice: Array<VoiceNote>
  /** Marks the current reading done; returns false if it already was. */
  markDone: () => boolean
  setBoard: (board: RanksBoard) => void
  /** Records a nudge; returns true if this student was already nudged. */
  nudge: (rank: number) => boolean
  toggleReaction: (postId: number) => void
  addVoiceNote: (secs: number) => void
  /** Adds (or with negative values, takes back) XP and coins. */
  reward: (xp: number, coins: number) => void
}

export const useStudyStore = create<StudyState>()((set, get) => ({
  xp: me.xp,
  coins: me.coins,
  rank: me.rank,
  marked: false,
  board: 'lms',
  nudged: {},
  reacted: {},
  voice: initialVoiceNotes,
  markDone: () => {
    if (get().marked) return false
    set((s) => ({
      marked: true,
      xp: s.xp + reading.xp,
      coins: s.coins + reading.coins,
    }))
    return true
  },
  setBoard: (board) => set({ board }),
  nudge: (rank) => {
    const already = get().nudged[rank] === true
    set((s) => ({ nudged: { ...s.nudged, [rank]: true } }))
    return already
  },
  toggleReaction: (postId) =>
    set((s) => ({ reacted: { ...s.reacted, [postId]: !s.reacted[postId] } })),
  reward: (xp, coins) => set((s) => ({ xp: s.xp + xp, coins: s.coins + coins })),
  addVoiceNote: (secs) =>
    set((s) => ({
      voice: [
        {
          id: crypto.randomUUID(),
          who: 'you',
          text: 'Voice note to Table 4',
          secs,
          when: 'just now',
        },
        ...s.voice,
      ],
    })),
}))
