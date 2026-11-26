import { describe, expect, it } from 'vitest'
import { messages, noResults } from './messages'

function allTexts(): string[] {
  return Object.values(messages).flatMap((value) =>
    typeof value === 'function' ? [value('Deal'), value('Contact')] : [value],
  )
}

describe('messages', () => {
  it('match the wording in spec 4.10', () => {
    expect(messages.saved('Deal')).toBe('Deal saved')
    expect(messages.deleted('Contact')).toBe('Contact deleted')
    expect(messages.saveFailed).toBe("Couldn't save. Check the fields marked in red.")
    expect(messages.moveFailed).toBe("Couldn't move the deal. Try again.")
    expect(messages.duplicateEmail).toBe('A contact with this email already exists')
  })
  it('never use an exclamation mark', () => {
    for (const text of [...allTexts(), noResults('acme', 'deals')]) expect(text).not.toContain('!')
  })
  it('names the search in the empty state', () =>
    expect(noResults('acme', 'deals')).toBe('No deals match "acme".'))
})
