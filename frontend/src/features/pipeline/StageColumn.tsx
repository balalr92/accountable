import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import type { Card, Column } from '../../api/types'
import { formatMoneyShort } from '../../lib/money'
import { stageInfo } from '../../lib/stages'
import { SortableCard } from './SortableCard'
import styles from './Board.module.css'

/** The ring shows expected revenue as a share of the column's value. */
function Ring({ share, color }: { share: number; color: string }) {
  const radius = 16
  const circumference = 2 * Math.PI * radius
  return (
    <svg
      className={styles.ring}
      width="40"
      height="40"
      viewBox="0 0 40 40"
      role="img"
      aria-label={`${Math.round(share * 100)}% expected`}
    >
      <circle cx="20" cy="20" r={radius} fill="none" stroke="var(--line)" strokeWidth="5" />
      <circle
        cx="20"
        cy="20"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${circumference * share} ${circumference}`}
        transform="rotate(-90 20 20)"
      />
    </svg>
  )
}

interface Props {
  column: Column
  ids: number[]
  cards: Map<number, Card>
  justDragged: () => boolean
  onAdd: () => void
}

export function StageColumn({ column, ids, cards, justDragged, onAdd }: Props) {
  const info = stageInfo(column.stage)
  const { setNodeRef, isOver } = useDroppable({ id: `col:${column.stage}` })
  const share = column.total_value > 0 ? column.expected_revenue / column.total_value : 0
  return (
    <section className={styles.col} aria-label={`${column.stage} column`}>
      <header className={styles.head}>
        <span
          className="dot"
          style={{ background: info.color, width: 8, height: 8, borderRadius: '50%' }}
        />
        <h2 className={styles.name}>{column.stage}</h2>
        <span className={styles.count} data-testid={`count-${column.stage}`}>
          {column.count}
        </span>
      </header>
      <div className={styles.figs}>
        <Ring share={share} color={info.color} />
        <div>
          <span
            className={`num ${styles.big}`}
            data-testid={`total-${column.stage}`}
            data-value={column.total_value}
          >
            {formatMoneyShort(column.total_value)}
          </span>
          <span className={styles.small}>Expected {formatMoneyShort(column.expected_revenue)}</span>
        </div>
      </div>
      <button type="button" className={styles.add} onClick={onAdd}>
        <Plus size={14} />
        Add deal
      </button>
      <div ref={setNodeRef} className={`${styles.list} ${isOver ? styles.over : ''}`}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {ids.map((id) => {
            const card = cards.get(id)
            return card ? (
              <SortableCard
                key={id}
                card={card}
                stage={column.stage}
                compact={false}
                justDragged={justDragged}
              />
            ) : null
          })}
        </SortableContext>
      </div>
    </section>
  )
}
