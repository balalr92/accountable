import { describe, expect, it } from 'vitest'
import { contactSchema, toContactBody } from './contactSchema'

const valid = {
  name: 'Dana',
  email: 'dana@northwind.com',
  phone: '',
  job_title: '',
  organization: null,
  status: 'lead' as const,
}

function errorFields(values: object): string[] {
  const result = contactSchema.safeParse(values)
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]))
}

describe('contactSchema', () => {
  it('accepts a name, status and an email', () => expect(errorFields(valid)).toEqual([]))
  it('accepts a phone instead of an email', () =>
    expect(errorFields({ ...valid, email: '', phone: '+1 415 555 0134' })).toEqual([]))
  it('needs an email or a phone', () =>
    expect(errorFields({ ...valid, email: '' })).toEqual(['email']))
  it('needs a name', () => expect(errorFields({ ...valid, name: ' ' })).toEqual(['name']))
  it('rejects a bad email', () =>
    expect(errorFields({ ...valid, email: 'not-an-email' })).toEqual(['email']))
  it('rejects an unknown status', () =>
    expect(errorFields({ ...valid, status: 'friend' })).toEqual(['status']))
  it('sends the organization id and nulls for empty fields', () => {
    expect(toContactBody({ ...valid, organization: { id: 4, label: 'Northwind' } })).toEqual({
      name: 'Dana',
      email: 'dana@northwind.com',
      phone: null,
      job_title: null,
      organization_id: 4,
      status: 'lead',
    })
  })
})
