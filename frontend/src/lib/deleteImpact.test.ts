import { describe, expect, it } from 'vitest'
import { deleteImpactSentence } from './deleteImpact'

describe('deleteImpactSentence', () => {
  it('organization names its contacts and deals', () => {
    expect(deleteImpactSentence('organization', { contacts: 4, deals: 3 })).toBe(
      'Its 4 contacts and 3 deals will be kept, with no organization.',
    )
  })
  it('uses the singular for one', () => {
    expect(deleteImpactSentence('organization', { contacts: 1, deals: 1 })).toBe(
      'Its 1 contact and 1 deal will be kept, with no organization.',
    )
  })
  it('leaves out what is zero', () => {
    expect(deleteImpactSentence('organization', { contacts: 2, deals: 0 })).toBe(
      'Its 2 contacts will be kept, with no organization.',
    )
    expect(deleteImpactSentence('organization', { contacts: 0, deals: 0 })).toBe(
      'No contacts or deals are linked to it.',
    )
  })
  it('contact deletes its activities and keeps its deals', () => {
    expect(deleteImpactSentence('contact', { activities: 5, deals: 2 })).toBe(
      'Its 5 activities will be deleted. Its 2 deals will be kept, with no main contact.',
    )
    expect(deleteImpactSentence('contact', { activities: 0, deals: 1 })).toBe(
      'Its 1 deal will be kept, with no main contact.',
    )
    expect(deleteImpactSentence('contact', { activities: 0, deals: 0 })).toBe(
      'Nothing else is linked to it.',
    )
  })
  it('deal deletes its activities including stage changes', () => {
    expect(deleteImpactSentence('deal', { activities: 3 })).toBe(
      'Its 3 activities, including stage changes, will be deleted.',
    )
    expect(deleteImpactSentence('deal', { activities: 1 })).toBe(
      'Its 1 activity, including stage changes, will be deleted.',
    )
    expect(deleteImpactSentence('deal', { activities: 0 })).toBe('It has no activities.')
  })
})
