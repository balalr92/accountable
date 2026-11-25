import { Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '../../components/Button'
import { Panel } from '../../components/Panel'
import styles from './RecordHeader.module.css'

interface Props {
  title: string
  badge?: ReactNode
  children?: ReactNode
  deleteLabel: string
  onEdit: () => void
  onDelete: () => void
}

/** The card at the top of a record page: name, details, Edit and Delete. */
export function RecordHeader({ title, badge, children, deleteLabel, onEdit, onDelete }: Props) {
  return (
    <Panel className={styles.header}>
      <div className={styles.top}>
        <div className={styles.title}>
          <h1 className="page-title">{title}</h1>
          {badge}
        </div>
        <div className={styles.actions}>
          <Button icon={<Pencil size={15} />} onClick={onEdit}>
            Edit
          </Button>
          <Button icon={<Trash2 size={15} />} onClick={onDelete}>
            {deleteLabel}
          </Button>
        </div>
      </div>
      {children}
    </Panel>
  )
}

export function Facts({ children }: { children: ReactNode }) {
  return <div className={styles.facts}>{children}</div>
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.fact}>
      <span className="label">{label}</span>
      <span>{children}</span>
    </div>
  )
}
