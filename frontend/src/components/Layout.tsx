import { Outlet } from 'react-router-dom'
import styles from './Layout.module.css'
import { TopBar } from './TopBar'

/** Content up to 1440px wide with 32px padding, under the top bar (spec 4.3). */
export function Layout() {
  return (
    <div className={styles.wrap}>
      <TopBar />
      <main>
        <Outlet />
      </main>
    </div>
  )
}
