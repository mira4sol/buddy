import { BookOpen, ChartColumn, House, MessageSquareText, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavSection = 'home' | 'courses' | 'ranks' | 'feed' | 'me'

export type NavItem = {
  section: NavSection
  label: string
  to: '/' | '/courses' | '/ranks' | '/feed' | '/me'
  icon: LucideIcon
}

export const navItems: Array<NavItem> = [
  { section: 'home', label: 'Home', to: '/', icon: House },
  { section: 'courses', label: 'Courses', to: '/courses', icon: BookOpen },
  { section: 'ranks', label: 'Ranks', to: '/ranks', icon: ChartColumn },
  { section: 'feed', label: 'Feed', to: '/feed', icon: MessageSquareText },
  { section: 'me', label: 'Me', to: '/me', icon: User },
]

/** Library, the campus map and schools have no tab: no item is highlighted there. */
const UNTABBED = ['/library', '/campus', '/school']

/** Which tab a path belongs to; null for screens without one. */
export const sectionFor = (pathname: string): NavSection | null => {
  if (UNTABBED.some((p) => pathname.startsWith(p))) return null
  if (pathname.startsWith('/courses')) return 'courses'
  if (pathname.startsWith('/ranks')) return 'ranks'
  if (pathname.startsWith('/feed')) return 'feed'
  if (pathname.startsWith('/me')) return 'me'
  return 'home'
}
