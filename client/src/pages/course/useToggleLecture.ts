import { myClass } from '#/lib/sample-admin'
import { assessmentKey, lectureKey, lectureReward } from '#/lib/sample-courses'
import { findCourse } from '#/store/useCatalogStore'
import { weekItems } from '#/lib/lectures'
import { useCourseStore } from '#/store/useCourseStore'
import { useToastStore } from '#/store/useToastStore'

/** Tick or untick one lecture. The toast says what changed and offers Undo. */
export const useToggleLecture = () => {
  const toggleItem = useCourseStore((s) => s.toggleItem)
  const toggleLecture = (courseId: string, week: number, lecture: number) =>
    toggleItem(courseId, lectureKey(week, lecture))
  const show = useToastStore((s) => s.show)
  return (courseId: string, week: number, lecture: number) => {
    const result = toggleLecture(courseId, week, lecture)
    const course = findCourse(myClass, courseId)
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

/** Tick or untick the assessment after a week, with an Undo toast. */
export const useToggleAssessment = () => {
  const toggleItem = useCourseStore((s) => s.toggleItem)
  const show = useToastStore((s) => s.show)
  return (courseId: string, week: number) => {
    const key = assessmentKey(week)
    const result = toggleItem(courseId, key)
    const course = findCourse(myClass, courseId)
    const name = `${course?.code.replace('MIVA-', '') ?? ''} ${course?.weeks[week - 1].assessment?.title ?? 'assessment'}`
    const undo = { label: 'Undo', onClick: () => toggleItem(courseId, key) }
    const reward = `${lectureReward.xp} XP · ${lectureReward.coins} coins`
    show(
      result === 'done'
        ? { badge: `+${lectureReward.xp}`, title: `${name} done`, sub: `+${reward}`, action: undo }
        : { title: `${name} unticked`, sub: `−${reward} taken back`, action: undo },
    )
  }
}
