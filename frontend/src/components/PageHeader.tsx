import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'

interface Props {
  title: string
  subtitle?: ReactNode
  aside?: ReactNode
}

export function PageHeader({ title, subtitle, aside }: Props) {
  return (
    <div className={styles.row}>
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="sub">{subtitle}</div>}
      </div>
      {aside && <div className={styles.aside}>{aside}</div>}
    </div>
  )
}
