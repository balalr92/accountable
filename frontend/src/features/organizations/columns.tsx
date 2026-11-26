import { createColumnHelper } from '@tanstack/react-table'
import type { Organization } from '../../api/types'
import type { AppFeatures } from '../../components/DataTable'
import { formatMoney } from '../../lib/money'

const helper = createColumnHelper<AppFeatures, Organization>()

/** Spec 4.4: name, industry, website, contacts, open deals value. */
export const organizationColumns = helper.columns([
  helper.accessor('name', {
    id: 'name',
    header: 'Name',
    cell: (info) => <strong>{info.getValue()}</strong>,
  }),
  helper.accessor('industry', {
    id: 'industry',
    header: 'Industry',
    cell: (info) => info.getValue() ?? '-',
  }),
  helper.accessor('website', {
    id: 'website',
    header: 'Website',
    cell: (info) => (info.getValue() ?? '-').replace(/^https?:\/\//, ''),
  }),
  helper.accessor('contact_count', { id: 'contact_count', header: 'Contacts' }),
  helper.accessor('open_value', {
    id: 'open_value',
    header: 'Open deals value',
    cell: (info) => formatMoney(info.getValue()),
  }),
])

export const organizationSortable = ['name', 'industry', 'contact_count', 'open_value']
export const organizationRightAligned = ['contact_count', 'open_value']
