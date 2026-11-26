import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useNavigate } from 'react-router-dom'
import type { Card } from '../../api/types'
import { CompactCard } from './CompactCard'
import { DealCard } from './DealCard'
import styles from './SortableCard.module.css'

interface Props {
  card: Card
  stage: string
  compact: boolean
  /** True for a moment after a drop, so the drop is not read as a click. */
  justDragged: () => boolean
}

/** A card that can be dragged with mouse, touch or keyboard, and opened with a click. */
export function SortableCard({ card, stage, compact, justDragged }: Props) {
  const navigate = useNavigate()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card.id,
  })
  const open = () => navigate(`/deals/${card.id}`)
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${styles.item} ${compact ? styles.compact : ''} ${isDragging ? styles.placeholder : ''}`}
      data-testid={`card-${card.id}`}
      aria-label={`${card.name}, ${stage}`}
      {...attributes}
      role="button" // dnd-kit sets these two as well; saying so here lets the a11y lint see them
      tabIndex={0}
      {...listeners}
      onClick={() => {
        if (!justDragged()) open()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') open()
        else listeners?.onKeyDown?.(event)
      }}
    >
      <div className={isDragging ? styles.hidden : undefined}>
        {compact ? <CompactCard card={card} /> : <DealCard card={card} stage={stage} />}
      </div>
    </div>
  )
}
