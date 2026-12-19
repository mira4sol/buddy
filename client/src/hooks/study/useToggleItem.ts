import { useMutation, useQueryClient } from '@tanstack/react-query'
import { setTick } from '#/services/study.service'
import { useToastStore } from '#/store/useToastStore'
import { dayKey } from '#/lib/date'
import { meQueries } from '#/hooks/me/queries'
import { ranksQueries } from '#/hooks/ranks/queries'
import { feedQueries } from '#/hooks/feed/queries'
import { studyQueries } from './queries'

export type ToggleTarget = {
  itemId: string
  done: boolean
  /** Names for the toast: "MTH 102 lecture 2", "MTH 102 week 5". */
  label: string
  weekLabel: string
}

const TICK = ['tick']

/** Ticks or unticks a lecture or assessment at once, then says what XP it was worth, with Undo. */
export const useToggleItem = () => {
  const queryClient = useQueryClient()
  const show = useToastStore((s) => s.show)
  const { queryKey } = studyQueries.progress()

  const write = (itemId: string, done: boolean) =>
    queryClient.setQueryData(queryKey, (progress) => {
      if (!progress) return progress
      const { [itemId]: _removed, ...rest } = progress.ticks
      return { ...progress, ticks: done ? { ...rest, [itemId]: dayKey(new Date()) } : rest }
    })

  const { mutate } = useMutation({
    mutationKey: TICK,
    mutationFn: ({ itemId, done }: ToggleTarget) => setTick(itemId, done),
    onMutate: async ({ itemId, done }) => {
      await queryClient.cancelQueries({ queryKey })
      write(itemId, done)
    },
    onError: (_error, { itemId, done }) => write(itemId, !done),
    onSuccess: (result, target) => {
      const { done, label, weekLabel } = target
      show({
        badge: result.xp > 0 ? `+${result.xp}` : undefined,
        title: result.weekDone ? `${weekLabel} finished` : `${label} ${done ? 'done' : 'unticked'}`,
        sub: result.xp > 0 ? `+${result.xp} XP` : result.xp < 0 ? `${-result.xp} XP taken back` : undefined,
        action: { label: 'Undo', onClick: () => mutate({ ...target, done: !done }) },
      })
    },
    onSettled: async () => {
      // With several ticks in flight, only the last one refreshes: earlier answers would flicker.
      if (queryClient.isMutating({ mutationKey: TICK }) > 1) return
      await Promise.all(
        [queryKey, meQueries.stats().queryKey, ranksQueries.all(), feedQueries.all()].map((key) =>
          queryClient.invalidateQueries({ queryKey: key }),
        ),
      )
    },
  })
  return mutate
}
