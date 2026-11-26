import { useState } from 'react'
import { listQuery } from '../../api/resource'
import { organizations } from '../../api/organizations'
import type { Organization } from '../../api/types'
import { useListState } from '../../lib/listParams'
import { ListScreen } from '../records/ListScreen'
import { useDeleteRecord } from '../records/useDeleteRecord'
import { organizationColumns, organizationRightAligned, organizationSortable } from './columns'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationsPage() {
  const { state, update } = useListState()
  const result = organizations.useList(listQuery(state))
  const [editing, setEditing] = useState<Organization | null | undefined>(undefined)
  const { requestDelete, dialog } = useDeleteRecord('organization', organizations)

  return (
    <>
      <ListScreen
        title="Organizations"
        noun="organization"
        nounPlural="organizations"
        newLabel="New organization"
        basePath="/organizations"
        state={state}
        update={update}
        result={result}
        columns={organizationColumns}
        sortable={organizationSortable}
        rightAligned={organizationRightAligned}
        onNew={() => setEditing(null)}
        onEdit={setEditing}
        onDelete={requestDelete}
      />
      {editing !== undefined && (
        <OrganizationForm organization={editing} onClose={() => setEditing(undefined)} />
      )}
      {dialog}
    </>
  )
}
