import { ArrowRight, FileText, Mail, Phone } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { ActivityType, Dashboard } from '../../api/types'
import { Panel } from '../../components/Panel'
import { relativeTime } from '../../lib/dates'
import styles from './Panels.module.css'

const ICONS: Record<ActivityType, ReactNode> = {
  note: <FileText size={14} />,
  call: <Phone size={14} />,
  email: <Mail size={14} />,
  stage_change: <ArrowRight size={14} />,
}

/** The nine newest activities of any type, in three columns. */
export function RecentActivity({ items }: { items: Dashboard['recent_activity'] }) {
  return (
    <Panel className={styles.card}>
      <h2 className="panel-title">Recent activity</h2>
      <div className={styles.recent} data-testid="recent-activity">
        {items.map((item) => (
          <div key={item.id} className={styles.act} data-testid="recent-item">
            <span
              className={`${styles.actIcon} ${item.type === 'stage_change' ? styles.stage : ''}`}
              aria-hidden="true"
            >
              {ICONS[item.type]}
            </span>
            <div>
              <div>{item.description}</div>
              <div className={styles.meta}>
                <Link
                  to={`/${item.linked.kind === 'deal' ? 'deals' : 'contacts'}/${item.linked.id}`}
                >
                  {item.linked.name}
                </Link>
                <span>. {relativeTime(item.occurred_at)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )
}
