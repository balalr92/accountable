import { createColumnHelper } from '@tanstack/react-table'
import { Link } from 'react-router-dom'
import type { Deal } from '../../api/types'
import type { AppFeatures } from '../../components/DataTable'
import { LateTag } from '../../components/LateTag'
import { StagePill } from '../../components/Pill'
import { formatDate } from '../../lib/dates'
import { formatMoney } from '../../lib/money'

const helper = createColumnHelper<AppFeatures, Deal>()

/** Spec 4.4: name, organization, stage, value, probability, expected revenue, close date. */
export const dealColumns = helper.columns([
  helper.accessor('name', {
    id: 'name',
    header: 'Name',
    cell: (info) => <strong>{info.getValue()}</strong>,
  }),
  helper.accessor('organization_name', {
    id: 'organization',
    header: 'Organization',
    cell: (info) =>
      info.row.original.organization_id ? (
        <Link
          to={`/organizations/${info.row.original.organization_id}`}
          onClick={(event) => event.stopPropagation()}
        >
          {info.getValue()}
        </Link>
      ) : (
        <span className="sub">No organization</span>
      ),
  }),
  helper.accessor('stage', {
    id: 'stage',
    header: 'Stage',
    cell: (info) => <StagePill stage={info.getValue()} />,
  }),
  helper.accessor('value', {
    id: 'value',
    header: 'Value',
    cell: (info) => formatMoney(info.getValue()),
  }),
  helper.accessor('probability', {
    id: 'probability',
    header: 'Prob.',
    cell: (info) => `${info.getValue()}%`,
  }),
  helper.accessor('expected_revenue', {
    id: 'expected_revenue',
    header: 'Expected revenue',
    cell: (info) => formatMoney(info.getValue()),
  }),
  helper.accessor('close_date', {
    id: 'close_date',
    header: 'Close date',
    cell: (info) => {
      const late = info.row.original.is_late
      return (
        <span
          style={{
            color: late ? 'var(--raspberry-ink)' : undefined,
            display: 'inline-flex',
            gap: 8,
            alignItems: 'center',
          }}
        >
          {late && <LateTag />}
          {formatDate(info.getValue())}
        </span>
      )
    },
  }),
])

export const dealSortable = ['name', 'organization', 'stage', 'value', 'probability', 'close_date']
export const dealRightAligned = ['value', 'probability', 'expected_revenue', 'close_date']
