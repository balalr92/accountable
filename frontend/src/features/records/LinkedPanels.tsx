import { Link } from 'react-router-dom'
import type { Contact, Deal } from '../../api/types'
import { LateTag } from '../../components/LateTag'
import { Panel } from '../../components/Panel'
import { StagePill, StatusPill } from '../../components/Pill'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'
import styles from './LinkedPanels.module.css'

export function DealsPanel({ deals, title = 'Deals' }: { deals: Deal[]; title?: string }) {
  return (
    <Panel className={styles.panel}>
      <h2 className="panel-title">{title}</h2>
      {deals.length === 0 && <p className="sub">No deals yet.</p>}
      <ul className={styles.list}>
        {deals.map((deal) => (
          <li key={deal.id}>
            <Link to={`/deals/${deal.id}`} className={styles.row}>
              <span className={styles.name}>{deal.name}</span>
              <span className={`num ${styles.value}`}>{formatMoney(deal.value)}</span>
              <span className={styles.meta}>
                <StagePill stage={deal.stage} />
                <span className={deal.is_late ? styles.late : undefined}>
                  {deal.is_late && <LateTag />} closes {formatDate(deal.close_date)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function ContactsPanel({ contacts }: { contacts: Contact[] }) {
  return (
    <Panel className={styles.panel}>
      <h2 className="panel-title">Contacts</h2>
      {contacts.length === 0 && <p className="sub">No contacts yet.</p>}
      <ul className={styles.list}>
        {contacts.map((contact) => (
          <li key={contact.id}>
            <Link to={`/contacts/${contact.id}`} className={styles.row}>
              <span className={styles.name}>{contact.name}</span>
              <span className={styles.value}>
                <StatusPill status={contact.status} />
              </span>
              <span className={styles.meta}>
                {contact.job_title ?? contact.email ?? contact.phone}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
