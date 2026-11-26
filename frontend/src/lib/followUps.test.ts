import { describe, expect, it } from 'vitest'
import { firstTab, timeLabel } from './followUps'

describe('firstTab', () => {
  it('opens on Overdue when there are any', () =>
    expect(firstTab({ overdue: 1, due_today: 2, upcoming: 3 })).toBe('overdue'))
  it('then Today', () =>
    expect(firstTab({ overdue: 0, due_today: 2, upcoming: 3 })).toBe('due_today'))
  it('then Upcoming', () =>
    expect(firstTab({ overdue: 0, due_today: 0, upcoming: 0 })).toBe('upcoming'))
})

describe('timeLabel', () => {
  it('counts overdue days', () => {
    expect(timeLabel('overdue', 3, '2026-11-18')).toBe('3 days')
    expect(timeLabel('overdue', 1, '2026-11-20')).toBe('1 day')
  })
  it('says Today', () => expect(timeLabel('due_today', 0, '2026-11-21')).toBe('Today'))
  it('shows the date for upcoming', () =>
    expect(timeLabel('upcoming', 2, '2026-11-23')).toBe('Mon 23 Nov'))
})
