import { Link } from '@tanstack/react-router'
import { cn } from '#/lib/cn'
import { navItems } from './navItems'
import type { NavSection } from './navItems'

type BottomNavProps = { active: NavSection | null }

export const BottomNav = ({ active }: BottomNavProps) => (
  <nav
    aria-label="Main"
    className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
  >
    <div className="mx-auto flex h-[84px] max-w-[640px] justify-between px-3 pt-2">
      {navItems.map(({ section, label, to, icon: Icon }) => {
        const isActive = section === active
        return (
          <Link
            key={section}
            to={to}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex w-[68px] flex-col items-center gap-1',
              isActive ? 'text-ink' : 'text-ink-3',
            )}
          >
            <Icon size={25} strokeWidth={isActive ? 2.2 : 1.8} />
            <span className={cn('text-[10.5px]', isActive ? 'font-semibold' : 'font-medium')}>
              {label}
            </span>
          </Link>
        )
      })}
    </div>
  </nav>
)
