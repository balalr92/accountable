import type { Stage } from '../lib/stages'
import { makeResource } from './resource'
import type { Deal, DealDetail } from './types'

/** `probability` is sent only when the user typed one (K6). */
export interface DealBody {
  name: string
  organization_id: number | null
  contact_id?: number | null
  stage: Stage
  value: number
  probability?: number
  close_date: string
}

export const deals = makeResource<Deal, DealDetail, DealBody>('deals')
