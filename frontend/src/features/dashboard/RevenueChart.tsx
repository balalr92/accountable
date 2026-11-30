import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Dashboard } from '../../api/types'
import { formatMoney, formatMoneyShort } from '../../lib/money'
import { monthLabel, monthLong } from './months'
import styles from './Charts.module.css'

type Month = Dashboard['monthly'][number]

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Month }[] }) {
  if (!active || !payload?.length) return null
  const month = payload[0].payload
  return (
    <div className={styles.chartTip} data-testid="revenue-tip">
      <strong>{monthLong(month.month)}</strong>
      <span className="num">{formatMoney(month.revenue_won)}</span>
      <span>
        {month.deals_won} {month.deals_won === 1 ? 'deal' : 'deals'} won
      </span>
    </div>
  )
}

/** Sea Green line with a soft fill on the dark panel, the latest value labelled (spec 4.9). */
export function RevenueChart({ months }: { months: Month[] }) {
  const last = months.length - 1
  return (
    <div data-testid="revenue-chart">
      <ResponsiveContainer width="100%" aspect={760 / 230}>
        <AreaChart data={months} margin={{ top: 18, right: 18, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--sea-green)" stopOpacity={0.35} />
              <stop offset="1" stopColor="var(--sea-green)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--rev-grid)" />
          <XAxis
            dataKey="month"
            tickFormatter={monthLabel}
            tickMargin={8}
            tickLine={false}
            axisLine={false}
            stroke="var(--rev-muted)"
            fontSize={11}
            fontFamily="var(--mono)"
          />
          <YAxis
            tickFormatter={formatMoneyShort}
            tickLine={false}
            axisLine={false}
            width={52}
            stroke="var(--rev-muted)"
            fontSize={11}
            fontFamily="var(--mono)"
          />
          <Tooltip content={<Tip />} cursor={{ stroke: 'var(--rev-cursor)' }} />
          <Area
            type="linear"
            isAnimationActive={false}
            dataKey="revenue_won"
            stroke="var(--sea-green)"
            strokeWidth={2.5}
            fill="url(#revenue-fill)"
            activeDot={{
              r: 5,
              stroke: 'var(--midnight)',
              strokeWidth: 2,
              fill: 'var(--sea-green)',
            }}
            dot={({ cx, cy, index }: { cx?: number; cy?: number; index?: number }) =>
              index === last && cx !== undefined && cy !== undefined ? (
                <g key="last">
                  <circle
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill="var(--sea-green)"
                    stroke="var(--rev-strong)"
                    strokeWidth={2}
                  />
                  <text
                    x={cx - 10}
                    y={cy - 12}
                    textAnchor="end"
                    fill="var(--rev-strong)"
                    fontSize={12}
                    fontWeight={600}
                    fontFamily="var(--mono)"
                  >
                    {formatMoneyShort(months[last].revenue_won)}
                  </text>
                </g>
              ) : (
                <g key={index} />
              )
            }
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
