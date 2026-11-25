import type { ReactNode } from 'react'
import styles from './PageHeader.module.css'

interface Props {
  title: string
  subtitle?: ReactNode
  aside?: ReactNode
  /** Centres the title block against the aside, as the pipeline mockup does. */
  centered?: boolean
}

export function PageHeader({ title, subtitle, aside, centered }: Props) {
  return (
    <div className={`${styles.row} ${centered ? styles.centered : ''}`}>
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="sub">{subtitle}</div>}
      </div>
      {aside && <div className={styles.aside}>{aside}</div>}
    </div>
  )
}
