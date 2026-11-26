import type { Dashboard } from '../../api/types'
import { formatMoneyShort } from '../../lib/money'
import styles from './Revenue.module.css'

/** The four headline tiles inside the dark revenue panel. */
export function KpiTiles({ kpis }: { kpis: Dashboard['kpis'] }) {
  return (
    <div className={styles.tiles}>
      <Tile
        label="Open pipeline"
        value={formatMoneyShort(kpis.open_value)}
        raw={kpis.open_value}
        note={`${kpis.open_count} open deals`}
      />
      <Tile
        label="Expected revenue"
        value={formatMoneyShort(kpis.expected_revenue)}
        raw={kpis.expected_revenue}
        note="Value x probability"
      />
      <Tile
        label="Deals won"
        value={String(kpis.deals_won_this_month)}
        raw={kpis.deals_won_this_month}
        note="This month"
      />
      <div className={styles.tile}>
        <span className="label">Win rate</span>
        <span className={`num ${styles.figure}`} data-testid="kpi-win-rate">
          {kpis.win_rate_90d}%
        </span>
        <div className={styles.meter} role="img" aria-label={`Win rate ${kpis.win_rate_90d}%`}>
          <i style={{ width: `${kpis.win_rate_90d}%` }} />
        </div>
        <span className={styles.note}>Last 90 days</span>
      </div>
    </div>
  )
}

function Tile({
  label,
  value,
  raw,
  note,
}: {
  label: string
  value: string
  raw: number
  note: string
}) {
  return (
    <div className={styles.tile}>
      <span className="label">{label}</span>
      <span
        className={`num ${styles.figure}`}
        data-testid={`kpi-${label.toLowerCase().replace(/\s+/g, '-')}`}
        data-value={raw}
      >
        {value}
      </span>
      <span className={styles.note}>{note}</span>
    </div>
  )
}
