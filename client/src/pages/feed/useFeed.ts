import { useState } from 'react'
import { useStudyStore } from '#/store/useStudyStore'

/** Reactions (in the store) and which voice clip is playing (local). */
export const useFeed = () => {
  const reacted = useStudyStore((s) => s.reacted)
  const toggleReaction = useStudyStore((s) => s.toggleReaction)
  const marked = useStudyStore((s) => s.marked)
  const [playing, setPlaying] = useState<number | null>(null)
  const togglePlay = (id: number) => setPlaying((current) => (current === id ? null : id))
  return { reacted, toggleReaction, marked, playing, togglePlay }
}
