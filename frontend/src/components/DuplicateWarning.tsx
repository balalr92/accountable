import { Link } from 'react-router-dom'
import type { Duplicate } from '../api/types'
import styles from './DuplicateWarning.module.css'

interface Props {
  message: string
  duplicates: Duplicate[]
  basePath: string
}

/** A warning, not an error: the form can still be saved (R-27). */
export function DuplicateWarning({ message, duplicates, basePath }: Props) {
  if (!duplicates.length) return null
  const first = duplicates[0]
  return (
    <p className={styles.warning} data-testid="duplicate-warning">
      <span className={styles.dot} aria-hidden="true" />
      <span>
        {message}.{' '}
        <Link to={`${basePath}/${first.id}`} target="_blank">
          {first.name}
        </Link>
      </span>
    </p>
  )
}
