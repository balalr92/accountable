import { describe, expect, it } from 'vitest'
import { organizationSchema, toOrganizationBody } from './organizationSchema'

const valid = { name: 'Acme', industry: '', website: '', notes: '' }

describe('organizationSchema', () => {
  it('needs a name', () => {
    expect(organizationSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false)
    expect(organizationSchema.safeParse(valid).success).toBe(true)
  })
  it('turns empty optional fields into null', () => {
    expect(toOrganizationBody({ ...valid, industry: 'Retail' })).toEqual({
      name: 'Acme',
      industry: 'Retail',
      website: null,
      notes: null,
    })
  })
})
