import { me, upNext } from '#/lib/sample-data'
import { useStudyStore } from '#/store/useStudyStore'

/** Values the campus cards derive from the live session. */
export const useCampusStats = () => {
  const xp = useStudyStore((s) => s.xp)
  const rank = useStudyStore((s) => s.rank)
  const marked = useStudyStore((s) => s.marked)
  return {
    weekXp: me.weekXpBase + (xp - me.xp),
    rank,
    itemsLeft: marked ? upNext.itemsLeft - 1 : upNext.itemsLeft,
    upNextPct: marked ? upNext.pctAfterMark : upNext.pct,
  }
}
