import { useDashboard } from '../../api/dashboard'
import { Panel } from '../../components/Panel'
import { formatLongToday, greeting } from '../../lib/dates'
import { messages } from '../../lib/messages'
import { FollowUpsPanel } from './FollowUpsPanel'
import { FunnelChart } from './FunnelChart'
import { RecentActivity } from './RecentActivity'
import { RevenuePanel } from './RevenuePanel'
import { WonLostChart } from './WonLostChart'
import styles from './Dashboard.module.css'
import panels from './Panels.module.css'

export function DashboardPage() {
  const { data, isPending, isError } = useDashboard()
  const now = new Date()
  return (
    <>
      <div className={styles.title}>
        <div>
          <div className={styles.greeting}>{greeting(now)}</div>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <div className="sub">{formatLongToday(now)}</div>
      </div>
      {isPending && <p className="sub">Loading...</p>}
      {isError && <p role="alert">{messages.loadFailed}</p>}
      {data && (
        <>
          <RevenuePanel data={data} />
          <section className={styles.row}>
            <Panel className={panels.card}>
              <div className={panels.head}>
                <div>
                  <h2 className="panel-title">Pipeline funnel</h2>
                  <div className="sub">Value reaching each stage</div>
                </div>
              </div>
              <FunnelChart rows={data.funnel} />
            </Panel>
            <Panel className={panels.card}>
              <div className={panels.head}>
                <div>
                  <h2 className="panel-title">Won and lost</h2>
                  <div className="sub">Deals by month</div>
                </div>
                <div className={panels.legend}>
                  <span className={panels.swatch} style={{ background: 'var(--sea-green)' }} />
                  Won
                  <span
                    className={panels.swatch}
                    style={{ background: 'var(--sea-mist)', marginLeft: 10 }}
                  />
                  Lost
                </div>
              </div>
              <WonLostChart months={data.monthly} />
            </Panel>
            <FollowUpsPanel followUps={data.follow_ups} />
          </section>
          <RecentActivity items={data.recent_activity} />
        </>
      )}
    </>
  )
}
