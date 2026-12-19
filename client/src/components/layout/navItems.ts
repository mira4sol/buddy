import { ChartColumn, BookOpen, Landmark, MessageSquareText, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavSection = 'campus' | 'library' | 'ranks' | 'feed' | 'me'

export type NavItem = {
  section: NavSection
  label: string
  to: '/' | '/library' | '/ranks' | '/feed' | '/me'
  icon: LucideIcon
}

export const navItems: Array<NavItem> = [
  { section: 'campus', label: 'Campus', to: '/', icon: Landmark },
  { section: 'library', label: 'Library', to: '/library', icon: BookOpen },
  { section: 'ranks', label: 'Ranks', to: '/ranks', icon: ChartColumn },
  { section: 'feed', label: 'Feed', to: '/feed', icon: MessageSquareText },
  { section: 'me', label: 'Me', to: '/me', icon: User },
]

/** Which tab a path belongs to: /school/ai is still Campus, /me/progress is Me. */
export const sectionFor = (pathname: string): NavSection => {
  if (pathname.startsWith('/library')) return 'library'
  if (pathname.startsWith('/ranks')) return 'ranks'
  if (pathname.startsWith('/feed')) return 'feed'
  if (pathname.startsWith('/me')) return 'me'
  return 'campus'
}
