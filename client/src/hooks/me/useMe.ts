import { useSuspenseQuery } from '@tanstack/react-query'
import { meQueries } from './queries'

/** The signed-in person. Route guards load it first, so it is always there. */
export const useMe = () => {
  const { data: me } = useSuspenseQuery(meQueries.me())
  return { ...me, canManageMyClass: me.class !== null && (me.isAdmin || me.class.role !== 'student') }
}

/** The student's class and its active semester. AppShell only shows student pages when both exist. */
export const useMyClass = () => {
  const { data: me } = useSuspenseQuery(meQueries.me())
  if (!me.class?.term) throw new Error('This page needs a class with an active semester')
  return { ...me.class, term: me.class.term }
}

/** XP, level, coins, streak, stars, badges and team. */
export const useMyStats = () => useSuspenseQuery(meQueries.stats()).data
