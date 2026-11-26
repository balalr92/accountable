import type { Totals } from '../../api/types'
import { formatMoney } from '../../lib/money'
import styles from './Board.module.css'

/** Open pipeline value, expected revenue and open deal count; they change as cards move. */
export function BoardStats({ totals }: { totals: Totals }) {
  return (
    <div className={styles.figures}>
      <Figure label="Open pipeline" value={formatMoney(totals.total_value)} />
      <Figure label="Expected revenue" value={formatMoney(totals.expected_revenue)} />
      <Figure label="Open deals" value={String(totals.count)} />
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.figure}>
      <span className="label">{label}</span>
      <span
        className={`num ${styles.big}`}
        data-testid={`stat-${label.toLowerCase().replace(/\s+/g, '-')}`}
      >
        {value}
      </span>
    </div>
  )
}
