import { useState } from 'react'
import type { Activity } from '../api/types'
import { Button } from './Button'
import styles from './TimelineItem.module.css'

interface Props {
  activity: Activity
  onSave: (description: string, followUpDate: string) => void
  onCancel: () => void
}

/** The description and follow-up date of an activity, edited in place on the timeline. */
export function ActivityEditor({ activity, onSave, onCancel }: Props) {
  const [text, setText] = useState(activity.description)
  const [followUp, setFollowUp] = useState(activity.follow_up_date ?? '')
  return (
    <div className={styles.edit}>
      <textarea
        aria-label="Description"
        value={text}
        rows={3}
        onChange={(event) => setText(event.target.value)}
      />
      <label className={styles.followLabel}>
        Follow up
        <input type="date" value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
      </label>
      <div className={styles.editActions}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="primary" onClick={() => onSave(text, followUp)} disabled={!text.trim()}>
          Save
        </Button>
      </div>
    </div>
  )
}
