/** Server-backed searches for the organization and contact pickers. */

import type { Option } from '../components/Combobox'
import { contacts } from './contacts'
import { organizations } from './organizations'

export async function searchOrganizations(text: string): Promise<Option[]> {
  const page = await organizations.list({ q: text, sort: 'name', page_size: 25 })
  return page.items.map((org) => ({ id: org.id, label: org.name, hint: org.industry }))
}

export async function searchContacts(text: string): Promise<Option[]> {
  const page = await contacts.list({ q: text, sort: 'name', page_size: 25 })
  return page.items.map((contact) => ({
    id: contact.id,
    label: contact.name,
    hint: contact.organization_name,
  }))
}
