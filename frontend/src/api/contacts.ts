import { makeResource } from './resource'
import type { Contact, ContactDetail, Status } from './types'

export interface ContactBody {
  name: string
  email?: string | null
  phone?: string | null
  job_title?: string | null
  organization_id?: number | null
  status: Status
}

export const contacts = makeResource<Contact, ContactDetail, ContactBody>('contacts')
