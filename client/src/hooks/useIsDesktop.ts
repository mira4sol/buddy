import { useSyncExternalStore } from 'react'

// Matches Tailwind's `lg` breakpoint: the sidebar layout starts here.
const QUERY = '(min-width: 1024px)'

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const getSnapshot = () => window.matchMedia(QUERY).matches

export const useIsDesktop = () => useSyncExternalStore(subscribe, getSnapshot)
