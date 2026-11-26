import type {
  Activity,
  Board,
  Card,
  Column,
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  DealDetail,
  Organization,
  OrganizationDetail,
} from '../api/types'
import { addDays, today } from '../lib/dates'
import { STAGES, type Stage } from '../lib/stages'

export const organization: Organization = {
  id: 1,
  name: 'Northwind',
  website: 'https://northwind.example',
  industry: 'Logistics',
  notes: 'Key account',
  contact_count: 1,
  deal_count: 1,
  open_value: 48000,
}

export const contact: Contact = {
  id: 2,
  name: 'Dana Reyes',
  email: 'dana@northwind.example',
  phone: '+1 415 555 0134',
  job_title: 'Head of Ops',
  organization_id: 1,
  organization_name: 'Northwind',
  status: 'qualified',
}

export const deal: Deal = {
  id: 3,
  name: 'Fleet tracking',
  organization_id: 1,
  organization_name: 'Northwind',
  contact_id: 2,
  contact_name: 'Dana Reyes',
  stage: 'Proposal',
  value: 48000,
  probability: 40,
  expected_revenue: 19200,
  close_date: addDays(today(), 30),
  is_late: false,
  position: 1,
}

export const activity: Activity = {
  id: 4,
  type: 'call',
  description: 'Walked through the proposal',
  occurred_at: new Date().toISOString(),
  contact_id: 2,
  contact_name: 'Dana Reyes',
  deal_id: 3,
  deal_name: 'Fleet tracking',
  follow_up_date: addDays(today(), 3),
  follow_up_done: false,
}

export const stageChange: Activity = {
  ...activity,
  id: 5,
  type: 'stage_change',
  description: 'Moved from Qualified to Proposal',
  follow_up_date: null,
}

export const organizationDetail: OrganizationDetail = {
  ...organization,
  expected_revenue: 19200,
  contacts: [contact],
  deals: [deal],
}

export const contactDetail: ContactDetail = {
  ...contact,
  organization: { id: 1, name: 'Northwind' },
  deals: [deal],
  timeline: [activity, stageChange],
}

export const dealDetail: DealDetail = {
  ...deal,
  organization: { id: 1, name: 'Northwind' },
  contact: { id: 2, name: 'Dana Reyes' },
  timeline: [activity, stageChange],
}

const card = (id: number, name: string): Card => ({
  id,
  name,
  organization_name: 'Northwind',
  value: 10000,
  probability: 40,
  close_date: addDays(today(), 10),
  is_late: false,
})

function column(stage: Stage, cards: Card[]): Column {
  return {
    stage,
    cards,
    count: cards.length,
    total_value: cards.length * 10000,
    expected_revenue: cards.length * 4000,
  }
}

export const board: Board = {
  columns: STAGES.map(({ name }) => {
    if (name === 'New') return column(name, [card(11, 'Depot rollout'), card(12, 'Pilot')])
    if (name === 'Won') return column(name, [card(13, 'Renewal')])
    return column(name, [])
  }),
  board: { count: 2, total_value: 20000, expected_revenue: 8000 },
}

export const dashboard: Dashboard = {
  kpis: {
    open_value: 120000,
    open_count: 6,
    expected_revenue: 45000,
    revenue_won_12m: 300000,
    revenue_won_this_month: 20000,
    revenue_won_last_month: 10000,
    month_change_percent: 100,
    deals_won_this_month: 2,
    win_rate_90d: 50,
  },
  monthly: [
    { month: '2026-10', revenue_won: 10000, deals_won: 1, deals_lost: 1 },
    { month: '2026-11', revenue_won: 20000, deals_won: 2, deals_lost: 0 },
  ],
  funnel: [
    { stage: 'New', value: 120000, deals: 6 },
    { stage: 'Qualified', value: 90000, deals: 4 },
    { stage: 'Proposal', value: 60000, deals: 3 },
    { stage: 'Negotiation', value: 30000, deals: 1 },
    { stage: 'Won', value: 20000, deals: 2 },
  ],
  stages: [{ stage: 'New', count: 2, value: 20000, expected_revenue: 2000 }],
  recent_activity: [
    {
      id: 4,
      type: 'call',
      description: 'Walked through the proposal',
      occurred_at: new Date().toISOString(),
      linked: { kind: 'deal', id: 3, name: 'Fleet tracking' },
    },
  ],
  follow_ups: {
    overdue: [
      {
        id: 6,
        type: 'email',
        description: 'Send the contract',
        follow_up_date: addDays(today(), -2),
        days: -2,
        linked: { kind: 'contact', id: 2, name: 'Dana Reyes' },
      },
    ],
    due_today: [],
    upcoming: [],
  },
}
