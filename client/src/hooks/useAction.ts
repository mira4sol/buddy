import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useToastStore } from '#/store/useToastStore'
import type { Toast } from '#/types/ui'

/**
 * A button or form that changes something on the server: runs it, confirms with
 * a toast and refreshes whatever is on screen. Failures show the API's message
 * (see lib/queryClient).
 */
export const useAction = <TInput = void, TResult = unknown>(
  run: (input: TInput) => Promise<TResult>,
  done?: (result: TResult, input: TInput) => Toast,
) => {
  const queryClient = useQueryClient()
  const show = useToastStore((s) => s.show)
  return useMutation({
    mutationFn: run,
    onSuccess: async (result, input) => {
      if (done) show(done(result, input))
      await queryClient.invalidateQueries()
    },
  })
}
