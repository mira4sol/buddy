import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { ApiError } from '#/lib/api'
import { Button } from '#/components/ui/Button'
import { MessageScreen } from './MessageScreen'
import type { ErrorComponentProps } from '@tanstack/react-router'

/** A page that couldn't load, with a way to try again. */
export const RouteError = ({ error, reset }: ErrorComponentProps) => {
  const router = useRouter()
  const queries = useQueryErrorResetBoundary()
  return (
    <MessageScreen
      title="That didn’t load"
      action={
        <Button
          onClick={() => {
            queries.reset()
            reset()
            void router.invalidate()
          }}
        >
          Try again
        </Button>
      }
    >
      {error instanceof ApiError ? error.message : 'Something went wrong on this page.'}
    </MessageScreen>
  )
}
