import { TrendingDown, TrendingUp } from 'lucide-react'
import type { Dashboard } from '../../api/types'
import { formatMoney, formatMoneyShort } from '../../lib/money'
import { KpiTiles } from './KpiTiles'
import { monthLabel } from './months'
import { RevenueChart } from './RevenueChart'
import styles from './Revenue.module.css'

function Badge({ data }: { data: Dashboard }) {
  const { kpis, monthly } = data
  const current = monthLabel(monthly[monthly.length - 1].month)
  const previous = monthLabel(monthly[monthly.length - 2].month)
  const change = kpis.month_change_percent
  const down = change !== null && change < 0
  const text =
    change === null
      ? `${formatMoneyShort(kpis.revenue_won_this_month)} in ${current}`
      : `${formatMoneyShort(kpis.revenue_won_this_month)} in ${current}, ${Math.abs(change)}% ${down ? 'below' : 'vs'} ${previous}`
  const Icon = down ? TrendingDown : TrendingUp
  return (
    <span className={`${styles.badge} ${down ? styles.down : ''}`} data-testid="month-badge">
      <Icon size={14} aria-hidden="true" />
      {text}
    </span>
  )
}

/** The one dark panel: revenue won over the last 12 months, with the four headline tiles. */
export function RevenuePanel({ data }: { data: Dashboard }) {
  const { kpis } = data
  return (
    <section className={styles.hero} aria-label="Revenue won">
      <div>
        <h2 className={styles.title}>Revenue won</h2>
        <div className={styles.sub}>Last 12 months</div>
        <div className={styles.total}>
          <span
            className={`num ${styles.totalNumber}`}
            data-testid="revenue-12m"
            data-value={kpis.revenue_won_12m}
          >
            {formatMoney(kpis.revenue_won_12m)}
          </span>
          <Badge data={data} />
        </div>
        <span
          className="sr-only"
          data-testid="revenue-this-month"
          data-value={kpis.revenue_won_this_month}
        >
          Revenue won this month {formatMoney(kpis.revenue_won_this_month)}
        </span>
        <RevenueChart months={data.monthly} />
      </div>
      <KpiTiles kpis={kpis} />
    </section>
  )
}
