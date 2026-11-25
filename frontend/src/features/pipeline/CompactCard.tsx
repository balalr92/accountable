import { memo } from 'react'
import type { Card } from '../../api/types'
import { formatMoneyShort } from '../../lib/money'
import styles from './CompactCard.module.css'

/** A one-line row in the Won and Lost panels. */
export const CompactCard = memo(function CompactCard({ card }: { card: Card }) {
  return (
    <div className={styles.mini}>
      <span className={styles.name}>{card.name}</span>
      <span className="num">{formatMoneyShort(card.value)}</span>
    </div>
  )
})
