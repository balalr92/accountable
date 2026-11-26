import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../../components/EmptyState'
import { messages } from '../../lib/messages'
import styles from './RecordLayout.module.css'

interface Props {
  back: { to: string; label: string }
  header: ReactNode
  main?: ReactNode
  side?: ReactNode
}

/** Two columns: the record and its timeline on the left, linked records on the right (spec 4.7). */
export function RecordLayout({ back, header, main, side }: Props) {
  return (
    <>
      <Link to={back.to} className={styles.back}>
        <ChevronLeft size={16} aria-hidden="true" />
        {back.label}
      </Link>
      <div className={styles.grid}>
        <div className={styles.main}>
          {header}
          {main}
        </div>
        <div className={styles.side}>{side}</div>
      </div>
    </>
  )
}

export function RecordStatus({
  loading,
  error,
  label,
}: {
  loading: boolean
  error: boolean
  label: string
}) {
  if (loading) return <p className="sub">Loading...</p>
  if (error) return <EmptyState message={`${label} not found. ${messages.loadFailed}`} />
  return null
}
