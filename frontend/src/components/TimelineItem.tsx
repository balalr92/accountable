import { ArrowRight, FileText, Mail, Pencil, Phone, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useDeleteActivity, useUpdateActivity } from '../api/activities'
import type { Activity } from '../api/types'
import { formatDate, formatDateTime, today } from '../lib/dates'
import { messages } from '../lib/messages'
import { Button } from './Button'
import { ConfirmDialog } from './ConfirmDialog'
import styles from './TimelineItem.module.css'

const ICONS: Record<Activity['type'], ReactNode> = {
  note: <FileText size={14} />,
  call: <Phone size={14} />,
  email: <Mail size={14} />,
  stage_change: <ArrowRight size={14} />,
}
const LABELS: Record<Activity['type'], string> = { note: 'Note', call: 'Call', email: 'Email', stage_change: 'Stage change' }

interface Props {
  activity: Activity
  /** Show a link to the deal on a contact's page. */
  showDealLink: boolean
}

export function TimelineItem({ activity, showDealLink }: Props) {
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(activity.description)
  const [followUp, setFollowUp] = useState(activity.follow_up_date ?? '')
  const [asking, setAsking] = useState(false)
  const update = useUpdateActivity()
  const remove = useDeleteActivity()
  const stage = activity.type === 'stage_change'
  const overdue = !!activity.follow_up_date && !activity.follow_up_done && activity.follow_up_date < today()

  async function saveEdit() {
    if (!text.trim()) return
    try {
      await update.mutateAsync({ id: activity.id, body: { description: text, follow_up_date: followUp || null } })
      toast.success(messages.saved('Activity'))
      setEditing(false)
    } catch {
      toast.error(messages.saveFailed)
    }
  }

  async function tick(done: boolean) {
    try {
      await update.mutateAsync({ id: activity.id, body: { follow_up_done: done } })
    } catch {
      toast.error(messages.saveFailed)
    }
  }

  async function confirmDelete() {
    try {
      await remove.mutateAsync(activity.id)
      toast.success(messages.deleted('Activity'))
    } catch {
      toast.error(messages.deleteFailed)
    }
    setAsking(false)
  }

  return (
    <li className={`${styles.item} ${stage ? styles.stage : ''}`} data-testid="timeline-item">
      <span className={`${styles.icon} ${stage ? styles.stageIcon : ''}`} aria-hidden="true">
        {ICONS[activity.type]}
      </span>
      <div className={styles.content}>
        <div className={styles.head}>
          <span className={styles.meta}>
            <span className="sr-only">{LABELS[activity.type]}. </span>
            {!stage && <strong>{LABELS[activity.type]}</strong>}
            <span className={`num ${styles.when}`}>{formatDateTime(activity.occurred_at)}</span>
            {showDealLink && activity.deal_id && (
              <Link className={styles.dealLink} to={`/deals/${activity.deal_id}`}>
                {activity.deal_name}
              </Link>
            )}
          </span>
          {!stage && !editing && (
            <span className={styles.actions}>
              <Button variant="ghost" aria-label="Edit activity" onClick={() => setEditing(true)}>
                <Pencil size={14} />
              </Button>
              <Button variant="ghost" aria-label="Delete activity" onClick={() => setAsking(true)}>
                <Trash2 size={14} />
              </Button>
            </span>
          )}
        </div>
        {editing ? (
          <div className={styles.edit}>
            <textarea aria-label="Description" value={text} rows={3} onChange={(event) => setText(event.target.value)} />
            <label className={styles.followLabel}>
              Follow up
              <input type="date" value={followUp} onChange={(event) => setFollowUp(event.target.value)} />
            </label>
            <div className={styles.editActions}>
              <Button onClick={() => setEditing(false)}>Cancel</Button>
              <Button variant="primary" onClick={saveEdit} disabled={!text.trim()}>
                Save
              </Button>
            </div>
          </div>
        ) : (
          <p className={stage ? styles.stageText : undefined}>{activity.description}</p>
        )}
        {activity.follow_up_date && !editing && (
          <label className={`${styles.follow} ${overdue ? styles.overdue : ''}`}>
            <input
              type="checkbox"
              checked={activity.follow_up_done}
              onChange={(event) => tick(event.target.checked)}
              aria-label="Follow-up done"
            />
            <span>
              Follow up <span className="num">{formatDate(activity.follow_up_date)}</span>
              {activity.follow_up_done ? ' (done)' : overdue ? ' (overdue)' : ''}
            </span>
          </label>
        )}
      </div>
      {asking && (
        <ConfirmDialog
          title="Delete this activity?"
          confirmLabel="Delete activity"
          busy={remove.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={confirmDelete}
        >
          <p>This can&apos;t be undone.</p>
        </ConfirmDialog>
      )}
    </li>
  )
}
