import { me } from '#/lib/sample-data'
import { formatNumber } from '#/lib/date'
import { useStudyStore } from '#/store/useStudyStore'

/** Level progress and headline stats for the signed-in student. */
export const useProfile = () => {
  const xp = useStudyStore((s) => s.xp)
  const coins = useStudyStore((s) => s.coins)
  return {
    xp,
    coins,
    xpToNext: me.nextLevelXp - xp,
    levelPct: xp / me.nextLevelXp,
    stats: [
      { id: 'streak', value: String(me.streakDays), label: 'day streak' },
      { id: 'coins', value: formatNumber(coins), label: 'coins' },
      { id: 'library', value: `${me.libraryHours} h`, label: 'in the library' },
    ],
  }
}
