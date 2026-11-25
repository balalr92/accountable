/** Shapes of the API's records (spec section 3). Dates are YYYY-MM-DD, timestamps ISO 8601. */

import type { Stage } from '../lib/stages'

export type Status = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email' | 'stage_change'

export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface Ref {
  id: number
  name: string | null
}

export interface Organization {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  deal_count: number
  open_value: number
}

export interface Contact {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: Status
}

export interface Deal {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  value: number
  probability: number
  expected_revenue: number
  close_date: string
  is_late: boolean
  position: number
}

export interface Activity {
  id: number
  type: ActivityType
  description: string
  occurred_at: string
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  follow_up_date: string | null
  follow_up_done: boolean
}

export interface OrganizationDetail extends Organization {
  contacts: Contact[]
  deals: Deal[]
  expected_revenue: number
}

export interface ContactDetail extends Contact {
  organization: Ref | null
  deals: Deal[]
  timeline: Activity[]
}

export interface DealDetail extends Deal {
  organization: Ref | null
  contact: Ref | null
  timeline: Activity[]
}

export interface Duplicate {
  id: number
  name: string
  email: string | null
}

export type DeleteImpact = Record<string, number>

export interface Card {
  id: number
  name: string
  organization_name: string | null
  value: number
  probability: number
  close_date: string
  is_late: boolean
}

export interface Totals {
  count: number
  total_value: number
  expected_revenue: number
}

export interface StageTotals extends Totals {
  stage: Stage
}

export interface Column extends StageTotals {
  cards: Card[]
}

export interface Board {
  columns: Column[]
  board: Totals
}

export interface MoveRequest {
  stage: Stage
  before_id?: number | null
  after_id?: number | null
  close_date?: string | null
}

export interface MoveResult {
  deal: Deal
  columns: StageTotals[]
  board: Totals
}

export interface Linked {
  kind: 'deal' | 'contact'
  id: number
  name: string | null
}

export interface RecentActivity {
  id: number
  type: ActivityType
  description: string
  occurred_at: string
  linked: Linked
}

export interface FollowUp {
  id: number
  type: ActivityType
  description: string
  follow_up_date: string
  days: number
  linked: Linked
}

export interface Dashboard {
  kpis: {
    open_value: number
    open_count: number
    expected_revenue: number
    revenue_won_12m: number
    revenue_won_this_month: number
    revenue_won_last_month: number
    month_change_percent: number | null
    deals_won_this_month: number
    win_rate_90d: number
  }
  monthly: { month: string; revenue_won: number; deals_won: number; deals_lost: number }[]
  funnel: { stage: Stage; value: number; deals: number }[]
  stages: { stage: Stage; count: number; value: number; expected_revenue: number }[]
  recent_activity: RecentActivity[]
  follow_ups: { overdue: FollowUp[]; due_today: FollowUp[]; upcoming: FollowUp[] }
}
