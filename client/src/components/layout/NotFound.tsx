import { Link } from '@tanstack/react-router'
import { buttonClass } from '#/components/ui/Button'
import { MessageScreen } from './MessageScreen'

export const NotFound = () => (
  <MessageScreen
    title="Nothing here"
    action={
      <Link to="/" className={buttonClass()}>
        Back home
      </Link>
    }
  >
    This page doesn’t exist, or it was removed.
  </MessageScreen>
)
