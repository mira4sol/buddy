import { reading, readingTable } from '#/lib/sample-data'
import { useHoldToTalk } from '#/hooks/useHoldToTalk'
import { useSecondsCounter } from '#/hooks/useSecondsCounter'
import { useStudyStore } from '#/store/useStudyStore'
import { useToastStore } from '#/store/useToastStore'

/** Shared state for both reading-room layouts: focus timer, mark done, walkie-talkie. */
export const useReadingRoom = () => {
  const focusSecs = useSecondsCounter(readingTable.focusStartSecs)
  const marked = useStudyStore((s) => s.marked)
  const voice = useStudyStore((s) => s.voice)
  const markDone = useStudyStore((s) => s.markDone)
  const addVoiceNote = useStudyStore((s) => s.addVoiceNote)
  const coins = useStudyStore((s) => s.coins)
  const show = useToastStore((s) => s.show)
  const talk = useHoldToTalk(addVoiceNote)

  const handleMarkDone = () => {
    if (!markDone()) return
    show({
      badge: `+${reading.xp}`,
      title: `+${reading.xp} XP · +${reading.coins} coins`,
      sub: `You marked “${reading.markedTitle}” as done on the LMS`,
    })
  }

  return { focusSecs, marked, voice, coins, talk, handleMarkDone }
}
