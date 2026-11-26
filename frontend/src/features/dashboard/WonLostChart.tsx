import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '../../api/types'
import { monthLabel, monthLong } from './months'
import styles from './Charts.module.css'

type Month = Dashboard['monthly'][number]

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Month }[] }) {
  if (!active || !payload?.length) return null
  const month = payload[0].payload
  return (
    <div className={styles.chartTip} data-testid="won-lost-tip">
      <strong>{monthLong(month.month)}</strong>
      <span>{month.deals_won} won</span>
      <span>{month.deals_lost} lost</span>
    </div>
  )
}

/** Grouped bars: deals won (Sea Green) and lost (Sea Mist) for each of the last 12 months. */
export function WonLostChart({ months }: { months: Month[] }) {
  const top = Math.max(...months.map((m) => Math.max(m.deals_won, m.deals_lost))) + 1
  const ticks = Array.from({ length: top + 1 }, (_, value) => value)
  return (
    <div data-testid="won-lost-chart">
      <ResponsiveContainer width="100%" aspect={420 / 250}>
        <BarChart data={months} margin={{ top: 8, right: 8, bottom: 0, left: -18 }} barGap={2}>
          <CartesianGrid vertical={false} stroke="#E3EAEC" />
          <XAxis
            dataKey="month"
            tickFormatter={(key: string) => monthLabel(key)[0]}
            tickLine={false}
            axisLine={false}
            stroke="#6E8A94"
            fontSize={11}
            fontFamily="var(--mono)"
          />
          <YAxis
            ticks={ticks}
            domain={[0, top]}
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            stroke="#6E8A94"
            fontSize={11}
            fontFamily="var(--mono)"
          />
          <Tooltip content={<Tip />} cursor={{ fill: 'rgba(7,59,76,.05)' }} />
          <Bar
            dataKey="deals_won"
            name="Won"
            isAnimationActive={false}
            fill="#06D6A0"
            radius={[4, 4, 0, 0]}
            maxBarSize={12}
          />
          <Bar
            dataKey="deals_lost"
            name="Lost"
            isAnimationActive={false}
            fill="#CDD8DB"
            radius={[4, 4, 0, 0]}
            maxBarSize={12}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
