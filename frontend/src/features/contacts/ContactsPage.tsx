import { useState } from 'react'
import { contacts } from '../../api/contacts'
import { listQuery } from '../../api/resource'
import type { Contact } from '../../api/types'
import { useListState } from '../../lib/listParams'
import { ListScreen } from '../records/ListScreen'
import { useDeleteRecord } from '../records/useDeleteRecord'
import { contactColumns, contactSortable } from './columns'
import { ContactForm } from './ContactForm'
import { StatusChips } from './StatusChips'

export function ContactsPage() {
  const { state, update } = useListState(['status'])
  const result = contacts.useList(listQuery(state))
  const [editing, setEditing] = useState<Contact | null | undefined>(undefined)
  const { requestDelete, dialog } = useDeleteRecord('contact', contacts)

  return (
    <>
      <ListScreen
        title="Contacts"
        noun="contact"
        nounPlural="contacts"
        newLabel="New contact"
        basePath="/contacts"
        state={state}
        update={update}
        result={result}
        columns={contactColumns}
        sortable={contactSortable}
        filters={
          <StatusChips
            value={state.filters.status[0] ?? ''}
            onChange={(status) => update({ filters: { status: status ? [status] : [] } })}
          />
        }
        onNew={() => setEditing(null)}
        onEdit={setEditing}
        onDelete={requestDelete}
      />
      {editing !== undefined && (
        <ContactForm contact={editing} onClose={() => setEditing(undefined)} />
      )}
      {dialog}
    </>
  )
}
