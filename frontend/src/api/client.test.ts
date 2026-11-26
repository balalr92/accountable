import { describe, expect, it } from 'vitest'
import { readFieldErrors } from './client'

describe('readFieldErrors', () => {
  it('puts each message under its field', () => {
    const { fieldErrors } = readFieldErrors([
      { loc: ['body', 'name'], msg: 'Field required', type: 'missing' },
      {
        loc: ['body', 'close_date'],
        msg: 'Pick a new close date of today or later to reopen',
        type: 'rule_violation',
      },
    ])
    expect(fieldErrors).toEqual({
      name: 'This field is required',
      close_date: 'Pick a new close date of today or later to reopen',
    })
  })
  it('keeps record-level errors apart and drops pydantic prefixes', () => {
    const { fieldErrors, formError } = readFieldErrors([
      { loc: ['body'], msg: 'Value error, Add an email or a phone number', type: 'value_error' },
    ])
    expect(fieldErrors).toEqual({})
    expect(formError).toBe('Add an email or a phone number')
  })
  it('copes with anything else', () => {
    expect(readFieldErrors('Not found')).toEqual({ fieldErrors: {}, formError: null })
  })
})
