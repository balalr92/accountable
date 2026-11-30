import type { Status } from '../api/types'
import { stageInfo } from '../lib/stages'
import styles from './Pill.module.css'

interface PillProps {
  background: string
  color: string
  children: string
}

export function Pill({ background, color, children }: PillProps) {
  return (
    <span className={styles.pill} style={{ background, color }}>
      {children}
    </span>
  )
}

export function StagePill({ stage }: { stage: string }) {
  const info = stageInfo(stage)
  return (
    <Pill background={info.color} color={info.text}>
      {stage}
    </Pill>
  )
}

const STATUS_COLORS: Record<Status, [string, string]> = {
  lead: ['var(--status-lead)', 'var(--status-lead-ink)'],
  qualified: ['var(--status-qualified)', 'var(--status-qualified-ink)'],
  customer: ['var(--status-customer)', 'var(--status-customer-ink)'],
}

export function StatusPill({ status }: { status: Status }) {
  const [background, color] = STATUS_COLORS[status]
  return (
    <Pill background={background} color={color}>
      {status[0].toUpperCase() + status.slice(1)}
    </Pill>
  )
}
