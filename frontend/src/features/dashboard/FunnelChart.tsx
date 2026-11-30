import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Dashboard } from '../../api/types'
import { formatMoney, formatMoneyShort } from '../../lib/money'
import { stageInfo } from '../../lib/stages'
import { funnelShape, slicePath } from './funnelShape'
import styles from './Charts.module.css'

const ROW = 44
const GAP = 6
const WIDTH = 380
const MAX = 220
const CX = 112

/** Stacked trapezoids, one per stage; each is as wide as the value reaching that stage. */
export function FunnelChart({ rows }: { rows: Dashboard['funnel'] }) {
  const slices = funnelShape(rows)
  const [hover, setHover] = useState<number | null>(null)
  const navigate = useNavigate()
  const height = slices.length * (ROW + GAP)
  const active = hover === null ? null : slices[hover]

  return (
    <div className={styles.funnel} data-testid="funnel">
      <svg viewBox={`0 0 ${WIDTH} ${height}`} width="100%" role="img" aria-label="Pipeline funnel">
        {slices.map((slice, index) => {
          const y = index * (ROW + GAP)
          const info = stageInfo(slice.stage)
          return (
            <g
              key={slice.stage}
              data-testid={`funnel-${slice.stage}`}
              role="link"
              tabIndex={0}
              aria-label={`${slice.stage}: ${formatMoney(slice.value)}, ${slice.deals} deals. Open in Deals`}
              className={styles.piece}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(index)}
              onBlur={() => setHover(null)}
              onClick={() => navigate(`/deals?stage=${slice.stage}`)}
              onKeyDown={(event) =>
                event.key === 'Enter' && navigate(`/deals?stage=${slice.stage}`)
              }
            >
              <path d={slicePath(slice, MAX, CX, y, ROW)} fill={info.color} />
              <text x="240" y={y + 19} fontSize="13" fontWeight="600" fill="var(--ink)">
                {slice.stage}
              </text>
              <text x="240" y={y + 36} fontSize="11" fill="var(--ink-2)">
                {formatMoneyShort(slice.value)}
                {slice.kept !== null ? ` . ${slice.kept}%` : ''}
              </text>
            </g>
          )
        })}
      </svg>
      {active && hover !== null && (
        <div
          className={styles.tip}
          role="status"
          style={{ top: `${((hover * (ROW + GAP)) / height) * 100}%` }}
          data-testid="funnel-tip"
        >
          <strong>{active.stage}</strong>
          <span className="num">{formatMoney(active.value)}</span>
          <span>
            {active.deals} {active.deals === 1 ? 'deal' : 'deals'}
          </span>
        </div>
      )}
    </div>
  )
}
