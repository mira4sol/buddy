import { BookOpen, Building2, ChartColumn, House, Landmark, LayoutDashboard, Library, Link2, MessageSquareText, Settings2, User, UserCog, Users, UsersRound } from 'lucide-react'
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
    | '/admin/universities'
    | '/admin/schools'
    | '/class'
    | '/class/groups'
    | '/class/moderators'
    | '/class/invites'
    | '/class/settings'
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
  { section: 'universities', label: 'Universities', to: '/admin/universities', icon: Landmark },
  { section: 'schools', label: 'Schools', to: '/admin/schools', icon: Building2 },
  { section: 'invites', label: 'Invite links', to: '/admin/invites', icon: Link2 },
]

export const classNavItems: Array<NavItem> = [
  { section: 'courses', label: 'Courses', to: '/class', icon: Library },
  { section: 'groups', label: 'Groups', to: '/class/groups', icon: UsersRound },
  { section: 'moderators', label: 'Moderators', to: '/class/moderators', icon: UserCog },
  { section: 'invites', label: 'Invite links', to: '/class/invites', icon: Link2 },
  { section: 'settings', label: 'Settings', to: '/class/settings', icon: Settings2 },
]

/** Which student tab a path belongs to. */
const sectionFor = (pathname: string): string => {
  if (pathname.startsWith('/courses')) return 'courses'
  if (pathname.startsWith('/ranks')) return 'ranks'
  if (pathname.startsWith('/feed')) return 'feed'
  if (pathname.startsWith('/me')) return 'me'
  return 'home'
}

const adminSectionFor = (pathname: string): string => {
  if (pathname.startsWith('/admin/users')) return 'users'
  if (pathname.startsWith('/admin/invites')) return 'invites'
  if (pathname.startsWith('/admin/universities')) return 'universities'
  if (pathname.startsWith('/admin/schools')) return 'schools'
  return 'overview'
}

const classSectionFor = (pathname: string): string => {
  if (pathname.startsWith('/class/groups')) return 'groups'
  if (pathname.startsWith('/class/moderators')) return 'moderators'
  if (pathname.startsWith('/class/invites')) return 'invites'
  if (pathname.startsWith('/class/settings')) return 'settings'
  return 'courses'
}

export type NavMode = 'student' | 'admin' | 'class'

/** Which navigation a path shows: the student tabs or one of the consoles. */
export const navFor = (pathname: string): { mode: NavMode; items: Array<NavItem>; active: string } => {
  if (pathname.startsWith('/admin')) return { mode: 'admin', items: adminNavItems, active: adminSectionFor(pathname) }
  if (pathname.startsWith('/class')) return { mode: 'class', items: classNavItems, active: classSectionFor(pathname) }
  return { mode: 'student', items: navItems, active: sectionFor(pathname) }
}
