import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { applyTheme, currentTheme, saveTheme, type Theme } from '../lib/theme'
import styles from './ThemeToggle.module.css'

/** The 36px mode switch at the far right of the top bar (spec R-30). */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(currentTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} mode`

  const toggle = () => {
    applyTheme(next)
    saveTheme(next)
    setTheme(next)
  }

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-label={label}
      title={label}
      data-theme-toggle
      onClick={toggle}
    >
      {theme === 'dark' ? (
        <Sun size={16} aria-hidden="true" />
      ) : (
        <Moon size={16} aria-hidden="true" />
      )}
    </button>
  )
}
