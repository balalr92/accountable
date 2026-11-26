import { makeResource } from './resource'
import type { Organization, OrganizationDetail } from './types'

export interface OrganizationBody {
  name: string
  website?: string | null
  industry?: string | null
  notes?: string | null
}

export const organizations = makeResource<Organization, OrganizationDetail, OrganizationBody>(
  'organizations',
)
