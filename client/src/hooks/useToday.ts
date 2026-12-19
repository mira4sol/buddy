import { dayKey } from '#/lib/date'
import { useNow } from './useNow'

/** Today's Lagos day key, refreshed every minute so it rolls over at midnight. */
export const useToday = () => dayKey(useNow(60_000))
