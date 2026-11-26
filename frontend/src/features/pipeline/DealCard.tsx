import { memo } from 'react'
import type { Card } from '../../api/types'
import { LateTag } from '../../components/LateTag'
import { formatDayMonth } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import { stageInfo } from '../../lib/stages'
import styles from './DealCard.module.css'

export function initials(organization: string | null): string {
  if (!organization) return '-'
  return organization
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

interface Props {
  card: Card
  stage: string
  lifted?: boolean
}

/** A full deal card for the open columns (spec 4.8). */
export const DealCard = memo(function DealCard({ card, stage, lifted = false }: Props) {
  return (
    <div
      className={`${styles.deal} ${card.is_late ? styles.late : ''} ${lifted ? styles.lifted : ''}`}
    >
      <div
        className={styles.avatar}
        style={{ background: stageInfo(stage).tint }}
        aria-hidden="true"
      >
        {initials(card.organization_name)}
      </div>
      <div className={styles.body}>
        <div className={styles.name}>{card.name}</div>
        <div className={styles.org}>{card.organization_name ?? 'No organization'}</div>
        <div className={styles.row}>
          <span className={styles.value}>{formatMoney(card.value)}</span>
          <span className={styles.when}>
            {card.is_late && <LateTag />}
            <span className={styles.date}>{formatDayMonth(card.close_date)}</span>
          </span>
        </div>
      </div>
    </div>
  )
})
