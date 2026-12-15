import { CircleDollarSign, User } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useUpdateActivity } from '../../api/activities'
import type { Dashboard, FollowUp } from '../../api/types'
import { Panel } from '../../components/Panel'
import { EMPTY_TEXT, firstTab, timeLabel, type FollowUpGroup } from '../../lib/followUps'
import { messages } from '../../lib/messages'
import styles from './Panels.module.css'

const TABS: { group: FollowUpGroup; label: string }[] = [
  { group: 'overdue', label: 'Overdue' },
  { group: 'due_today', label: 'Today' },
  { group: 'upcoming', label: 'Upcoming' },
]

const linkPath = (item: FollowUp) =>
  `/${item.linked.kind === 'deal' ? 'deals' : 'contacts'}/${item.linked.id}`

/** Follow-ups due in the next 14 days or overdue, with tabs and a tick box (R-14, R-15). */
export function FollowUpsPanel({ followUps }: { followUps: Dashboard['follow_ups'] }) {
  const counts = {
    overdue: followUps.overdue.length,
    due_today: followUps.due_today.length,
    upcoming: followUps.upcoming.length,
  }
  const [chosen, setChosen] = useState<FollowUpGroup | null>(null)
  const [ticked, setTicked] = useState<Set<number>>(new Set())
  const update = useUpdateActivity()
  const group = chosen ?? firstTab(counts)
  const items = followUps[group]

  async function tick(item: FollowUp) {
    setTicked((current) => new Set(current).add(item.id))
    try {
      await update.mutateAsync({ id: item.id, body: { follow_up_done: true } })
    } catch {
      toast.error(messages.saveFailed)
    } finally {
      setTicked((current) => {
        const next = new Set(current)
        next.delete(item.id)
        return next
      })
    }
  }

  return (
    <Panel className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2 className="panel-title">Follow-ups</h2>
          <div className="sub">Next 14 days</div>
        </div>
        <div className={styles.tabs} role="tablist" aria-label="Follow-up groups">
          {TABS.map((tab) => (
            <button
              key={tab.group}
              type="button"
              role="tab"
              aria-selected={group === tab.group}
              className={`${styles.tab} ${group === tab.group ? styles.on : ''}`}
              onClick={() => setChosen(tab.group)}
            >
              {tab.label} <span className="num">{counts[tab.group]}</span>
            </button>
          ))}
        </div>
      </div>
      <div
        className={styles.list}
        data-testid="follow-ups"
        role="tabpanel"
        aria-label={`${group.replace('_', ' ')} follow-ups`}
        tabIndex={0}
      >
        {items.length === 0 && <p className={styles.empty}>{EMPTY_TEXT[group]}</p>}
        {items.map((item) => (
          <div
            key={item.id}
            className={`${styles.fu} ${ticked.has(item.id) ? styles.fading : ''}`}
            data-testid="follow-up"
          >
            <input
              type="checkbox"
              className={styles.check}
              aria-label={`Mark done: ${item.description}`}
              checked={ticked.has(item.id)}
              onChange={() => tick(item)}
            />
            <div>
              <div>{item.description}</div>
              <Link to={linkPath(item)} className={styles.meta}>
                {item.linked.kind === 'deal' ? (
                  <CircleDollarSign size={13} aria-hidden="true" />
                ) : (
                  <User size={13} aria-hidden="true" />
                )}
                {item.linked.name}
              </Link>
            </div>
            <span className={`${styles.when} ${styles[group]}`}>
              {timeLabel(group, item.days, item.follow_up_date)}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  )
}
