import { useStudyStore } from '#/store/useStudyStore'
import { useToastStore } from '#/store/useToastStore'
import type { BehindStudent } from '#/types/study'

/** Nudge or invite a classmate who has gone quiet, with a toast either way. */
export const useNudge = () => {
  const nudged = useStudyStore((s) => s.nudged)
  const nudge = useStudyStore((s) => s.nudge)
  const show = useToastStore((s) => s.show)
  const send = (student: BehindStudent) => {
    const already = nudge(student.rank)
    show({
      title: already
        ? 'Already nudged today'
        : `${student.action === 'Nudge' ? 'Nudge' : 'Invite'} sent to ${student.name}`,
      sub: 'They get a notification to open the app',
    })
  }
  return { nudged, send }
}
