import { createColumnHelper } from '@tanstack/react-table'
import { Link } from 'react-router-dom'
import type { Contact } from '../../api/types'
import type { AppFeatures } from '../../components/DataTable'
import { StatusPill } from '../../components/Pill'

const helper = createColumnHelper<AppFeatures, Contact>()
const dash = (value: string | null) => value ?? '-'

/** Spec 4.4: name, status, organization, job title, email, phone. */
export const contactColumns = helper.columns([
  helper.accessor('name', {
    id: 'name',
    header: 'Name',
    cell: (info) => <strong>{info.getValue()}</strong>,
  }),
  helper.accessor('status', {
    id: 'status',
    header: 'Status',
    cell: (info) => <StatusPill status={info.getValue()} />,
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
        '-'
      ),
  }),
  helper.accessor('job_title', {
    id: 'job_title',
    header: 'Job title',
    cell: (info) => dash(info.getValue()),
  }),
  helper.accessor('email', { id: 'email', header: 'Email', cell: (info) => dash(info.getValue()) }),
  helper.accessor('phone', { id: 'phone', header: 'Phone', cell: (info) => dash(info.getValue()) }),
])

export const contactSortable = ['name', 'status', 'organization', 'email']
