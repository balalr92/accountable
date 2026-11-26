import { formatDate, today } from '../lib/dates'
import styles from './TimelineItem.module.css'

interface Props {
  followUpDate: string
  done: boolean
  onToggle: (done: boolean) => void
}

function statusSuffix(done: boolean, overdue: boolean) {
  if (done) return ' (done)'
  return overdue ? ' (overdue)' : ''
}

/** The follow-up date of an activity, with a checkbox to tick it off. */
export function FollowUpLine({ followUpDate, done, onToggle }: Props) {
  const overdue = !done && followUpDate < today()
  return (
    <label className={`${styles.follow} ${overdue ? styles.overdue : ''}`}>
      <input
        type="checkbox"
        checked={done}
        onChange={(event) => onToggle(event.target.checked)}
        aria-label="Follow-up done"
      />
      <span>
        Follow up <span className="num">{formatDate(followUpDate)}</span>
        {statusSuffix(done, overdue)}
      </span>
    </label>
  )
}
