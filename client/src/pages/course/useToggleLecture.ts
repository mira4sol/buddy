import { courseById, lectureKey, lectureReward } from '#/lib/sample-courses'
import { weekItems } from '#/lib/lectures'
import { useCourseStore } from '#/store/useCourseStore'
import { useToastStore } from '#/store/useToastStore'

/** Tick or untick one lecture. The toast says what changed and offers Undo. */
export const useToggleLecture = () => {
  const toggleLecture = useCourseStore((s) => s.toggleLecture)
  const show = useToastStore((s) => s.show)
  return (courseId: string, week: number, lecture: number) => {
    const result = toggleLecture(courseId, week, lecture)
    const course = courseById(courseId)
    const code = course?.code.replace('MIVA-', '') ?? ''
    const lectures = course ? weekItems(course.weeks[week - 1]) : []
    const undo = { label: 'Undo', onClick: () => toggleLecture(courseId, week, lecture) }
    const reward = `${lectureReward.xp} XP · ${lectureReward.coins} coins`
    if (result === 'undone') {
      show({ title: `${code} lecture unticked`, sub: `−${reward} taken back`, action: undo })
      return
    }
    const done = useCourseStore.getState().done[courseId] ?? {}
    const weekDone = lectures.every((_, l) => lectureKey(week, l + 1) in done)
    show({
      badge: `+${lectureReward.xp}`,
      title: weekDone ? `${code} week ${week} done` : `${code} lecture ${lecture} of ${lectures.length} done`,
      sub: `+${reward}`,
      action: undo,
    })
  }
}
