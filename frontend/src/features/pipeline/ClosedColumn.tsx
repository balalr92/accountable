import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Card, Column } from '../../api/types'
import { formatMoneyShort } from '../../lib/money'
import { stageInfo } from '../../lib/stages'
import { SortableCard } from './SortableCard'
import styles from './Board.module.css'

interface Props {
  column: Column
  ids: number[]
  cards: Map<number, Card>
  justDragged: () => boolean
  onAdd: () => void
}

/** Won or Lost: a narrow panel of compact rows with the full count and total. */
export function ClosedColumn({ column, ids, cards, justDragged, onAdd }: Props) {
  const info = stageInfo(column.stage)
  const { setNodeRef, isOver } = useDroppable({ id: `col:${column.stage}` })
  return (
    <section className={`${styles.col} ${styles.closedCol}`} aria-label={`${column.stage} column`}>
      <header className={styles.head}>
        <span
          style={{
            background: info.color,
            width: 8,
            height: 8,
            borderRadius: '50%',
            display: 'inline-block',
          }}
        />
        <h2 className={styles.name}>{column.stage}</h2>
        <span className={styles.count} data-testid={`count-${column.stage}`}>
          {column.count}
        </span>
      </header>
      <div className={styles.figs}>
        <div>
          <span
            className={`num ${styles.big}`}
            data-testid={`total-${column.stage}`}
            data-value={column.total_value}
          >
            {formatMoneyShort(column.total_value)}
          </span>
          <span className={styles.small}>{column.stage} in total</span>
        </div>
      </div>
      <button
        type="button"
        className={styles.add}
        onClick={onAdd}
        aria-label={`Add deal to ${column.stage}`}
      >
        <Plus size={14} />
        Add
      </button>
      <div
        ref={setNodeRef}
        className={`${styles.list} ${styles.closedList} ${isOver ? styles.over : ''}`}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {ids.map((id) => {
            const card = cards.get(id)
            return card ? (
              <SortableCard
                key={id}
                card={card}
                stage={column.stage}
                compact
                justDragged={justDragged}
              />
            ) : null
          })}
        </SortableContext>
      </div>
      <Link to={`/deals?stage=${column.stage}`} className={styles.viewAll}>
        View all {column.count} in Deals
      </Link>
    </section>
  )
}
