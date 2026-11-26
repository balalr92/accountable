import { describe, expect, it } from 'vitest'
import { makeDealSchema, toDealBody, type DealValues } from './dealSchema'

const TODAY = '2026-11-21'
const values: DealValues = {
  name: 'Fleet tracking',
  organization: { id: 1, label: 'Northwind' },
  contact: null,
  stage: 'Proposal',
  value: 48000,
  probability: '40',
  close_date: '2026-12-12',
}
const schema = (originalStage: 'Won' | 'Proposal' | null = null) =>
  makeDealSchema({ originalStage, today: TODAY })

function errorFields(input: object, originalStage: 'Won' | 'Proposal' | null = null): string[] {
  const result = schema(originalStage).safeParse(input)
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]))
}

describe('dealSchema', () => {
  it('accepts a complete deal', () => expect(errorFields(values)).toEqual([]))
  it('accepts a value of 0', () => expect(errorFields({ ...values, value: 0 })).toEqual([]))
  it('needs a name, organization, value and close date', () => {
    const fields = errorFields({
      ...values,
      name: '',
      organization: null,
      value: null,
      close_date: '',
    })
    expect(fields.sort()).toEqual(['close_date', 'name', 'organization', 'value'])
  })
  it('rejects a negative value and decimals', () => {
    expect(errorFields({ ...values, value: -1 })).toEqual(['value'])
    expect(errorFields({ ...values, value: 12.5 })).toEqual(['value'])
  })
  it('keeps the probability between 0 and 100', () => {
    expect(errorFields({ ...values, probability: '101' })).toEqual(['probability'])
    expect(errorFields({ ...values, probability: '-1' })).toEqual(['probability'])
    expect(errorFields({ ...values, probability: '' })).toEqual([])
  })
  it('blocks reopening a closed deal until the close date is today or later (R-28)', () => {
    const reopened = { ...values, stage: 'New' as const, close_date: '2026-11-20' }
    expect(errorFields(reopened, 'Won')).toEqual(['close_date'])
    expect(errorFields({ ...reopened, close_date: TODAY }, 'Won')).toEqual([])
    expect(errorFields(reopened, 'Proposal')).toEqual([])
  })
})

describe('toDealBody', () => {
  it('leaves probability out unless the user typed one', () => {
    expect(toDealBody(values, false)).not.toHaveProperty('probability')
    expect(toDealBody(values, true)).toHaveProperty('probability', 40)
  })
  it('sends ids for the organization and contact', () => {
    const body = toDealBody({ ...values, contact: { id: 7, label: 'Dana' } }, false)
    expect([body.organization_id, body.contact_id]).toEqual([1, 7])
  })
})
