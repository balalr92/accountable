import type { Activity } from '../api/types'
import { EmptyState } from './EmptyState'
import { Panel } from './Panel'
import { TimelineItem } from './TimelineItem'
import styles from './Timeline.module.css'

interface Props {
  items: Activity[]
  /** On a contact's page, entries from their deals link to the deal. */
  showDealLinks?: boolean
}

export function Timeline({ items, showDealLinks = false }: Props) {
  return (
    <Panel className={styles.panel}>
      <h2 className="panel-title">Timeline</h2>
      {items.length === 0 ? (
        <EmptyState message="Nothing logged yet. Log a note, call or email." />
      ) : (
        <ol className={styles.list}>
          {items.map((activity) => (
            <TimelineItem key={activity.id} activity={activity} showDealLink={showDealLinks} />
          ))}
        </ol>
      )}
    </Panel>
  )
}
