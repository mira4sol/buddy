import { BookOpen, Building2, ChartColumn, House, LayoutDashboard, Library, Link2, MessageSquareText, User, UserCog, Users, UsersRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export type NavItem = {
  /** Matches what sectionFor / adminSectionFor return for the item's pages. */
  section: string
  label: string
  to:
    | '/'
    | '/courses'
    | '/ranks'
    | '/feed'
    | '/me'
    | '/admin'
    | '/admin/users'
    | '/admin/invites'
    | '/admin/schools'
    | '/class'
    | '/class/groups'
    | '/class/managers'
    | '/class/invites'
  icon: LucideIcon
}

export const navItems: Array<NavItem> = [
  { section: 'home', label: 'Home', to: '/', icon: House },
  { section: 'courses', label: 'Courses', to: '/courses', icon: BookOpen },
  { section: 'ranks', label: 'Ranks', to: '/ranks', icon: ChartColumn },
  { section: 'feed', label: 'Feed', to: '/feed', icon: MessageSquareText },
  { section: 'me', label: 'Me', to: '/me', icon: User },
]

export const adminNavItems: Array<NavItem> = [
  { section: 'overview', label: 'Overview', to: '/admin', icon: LayoutDashboard },
  { section: 'users', label: 'Users', to: '/admin/users', icon: Users },
  { section: 'schools', label: 'Schools', to: '/admin/schools', icon: Building2 },
  { section: 'invites', label: 'Invite links', to: '/admin/invites', icon: Link2 },
]

export const classNavItems: Array<NavItem> = [
  { section: 'courses', label: 'Courses', to: '/class', icon: Library },
  { section: 'groups', label: 'Groups', to: '/class/groups', icon: UsersRound },
  { section: 'managers', label: 'Managers', to: '/class/managers', icon: UserCog },
  { section: 'invites', label: 'Invite links', to: '/class/invites', icon: Link2 },
]

/** Library, the campus map and schools have no tab: no item is highlighted there. */
const UNTABBED = ['/library', '/campus', '/school']

/** Which student tab a path belongs to; null for screens without one. */
export const sectionFor = (pathname: string): string | null => {
  if (UNTABBED.some((p) => pathname.startsWith(p))) return null
  if (pathname.startsWith('/courses')) return 'courses'
  if (pathname.startsWith('/ranks')) return 'ranks'
  if (pathname.startsWith('/feed')) return 'feed'
  if (pathname.startsWith('/me')) return 'me'
  return 'home'
}

const adminSectionFor = (pathname: string): string => {
  if (pathname.startsWith('/admin/users')) return 'users'
  if (pathname.startsWith('/admin/invites')) return 'invites'
  if (pathname.startsWith('/admin/schools')) return 'schools'
  return 'overview'
}

const classSectionFor = (pathname: string): string => {
  if (pathname.startsWith('/class/groups')) return 'groups'
  if (pathname.startsWith('/class/managers')) return 'managers'
  if (pathname.startsWith('/class/invites')) return 'invites'
  return 'courses'
}

export type NavMode = 'student' | 'admin' | 'class'

/** Which navigation a path shows: the student tabs or one of the consoles. */
export const navFor = (pathname: string): { mode: NavMode; items: Array<NavItem>; active: string | null } => {
  if (pathname.startsWith('/admin')) return { mode: 'admin', items: adminNavItems, active: adminSectionFor(pathname) }
  if (pathname.startsWith('/class')) return { mode: 'class', items: classNavItems, active: classSectionFor(pathname) }
  return { mode: 'student', items: navItems, active: sectionFor(pathname) }
}
