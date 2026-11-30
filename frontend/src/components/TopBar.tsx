import {
  Building,
  CircleDollarSign,
  LayoutDashboard,
  Plus,
  SquareKanban,
  Users,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useNewDeal } from '../features/deals/NewDealContext'
import { Button } from './Button'
import { GlobalSearch } from './GlobalSearch'
import { ThemeToggle } from './ThemeToggle'
import styles from './TopBar.module.css'

const TABS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pipeline', label: 'Pipeline', icon: SquareKanban },
  { to: '/deals', label: 'Deals', icon: CircleDollarSign },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/organizations', label: 'Organizations', icon: Building },
]

/** The same top bar on every screen; there is no sidebar (spec 4.3). */
export function TopBar() {
  const { openNewDeal } = useNewDeal()
  return (
    <nav className={styles.bar} aria-label="Main">
      <NavLink to="/" className={styles.brand} aria-label="Accountable home">
        <span className={styles.mark} />
        Accountable
      </NavLink>
      <div className={styles.tabs}>
        {TABS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            title={label}
            aria-label={label}
            data-label={label}
            className={({ isActive }) => `${styles.tab} ${isActive ? styles.active : ''}`}
          >
            <Icon size={16} aria-hidden="true" />
            <span className={styles.text}>{label}</span>
          </NavLink>
        ))}
      </div>
      <div className={styles.right}>
        <GlobalSearch />
        <Button variant="primary" icon={<Plus size={16} />} onClick={() => openNewDeal()}>
          New deal
        </Button>
        <ThemeToggle />
      </div>
    </nav>
  )
}
