import type { APIRequestContext } from '@playwright/test'
import { unique } from './fixtures'
import { TEST_MOMENT } from './testDay'

/** Sets records up through the API so each flow starts from a known state (K15). */

export interface Made {
  id: number
  name: string
}

/** A day counted from the pinned test day, the same one the browser and the seed use. */
export function dayFromToday(offset: number): string {
  const date = new Date(TEST_MOMENT)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

async function create(request: APIRequestContext, path: string, data: object): Promise<Made> {
  const response = await request.post(`/api${path}`, { data })
  if (!response.ok()) throw new Error(`${path} failed: ${response.status()} ${await response.text()}`)
  return response.json()
}

export const makeOrganization = (request: APIRequestContext, label = 'Org', extra: object = {}) =>
  create(request, '/organizations', { name: unique(label), industry: 'Testing', ...extra })

export const makeContact = (request: APIRequestContext, extra: object = {}) =>
  create(request, '/contacts', {
    name: unique('Contact'),
    email: `${Date.now().toString(36)}${Math.floor(Math.random() * 10000)}@e2e-test.com`,
    status: 'lead',
    ...extra,
  })

export async function makeDeal(request: APIRequestContext, extra: Record<string, unknown> = {}): Promise<Made> {
  const organizationId = (extra.organization_id as number | undefined) ?? (await makeOrganization(request, 'Deal org')).id
  return create(request, '/deals', {
    name: unique('Deal'),
    organization_id: organizationId,
    stage: 'Proposal',
    value: 40_000,
    close_date: dayFromToday(30),
    ...extra,
  })
}

export async function makeActivity(request: APIRequestContext, extra: object) {
  return create(request, '/activities', {
    type: 'note',
    description: unique('Note'),
    occurred_at: new Date().toISOString(),
    ...extra,
  })
}

export async function patchDeal(request: APIRequestContext, id: number, data: object) {
  const response = await request.patch(`/api/deals/${id}`, { data })
  if (!response.ok()) throw new Error(`patch failed: ${response.status()} ${await response.text()}`)
}

export async function getJson<T = any>(request: APIRequestContext, path: string): Promise<T> {
  const response = await request.get(`/api${path}`)
  if (!response.ok()) throw new Error(`${path} failed: ${response.status()}`)
  return response.json()
}
