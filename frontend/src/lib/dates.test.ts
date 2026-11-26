import { describe, expect, it } from 'vitest'
import {
  addDays,
  formatDate,
  formatLongToday,
  greeting,
  relativeTime,
  timestampForDay,
  today,
} from './dates'

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min)

describe('formatDate', () => {
  it('reads as 21 Nov 2026', () => {
    expect(formatDate('2026-11-21')).toBe('21 Nov 2026')
    expect(formatDate('2026-01-05')).toBe('05 Jan 2026')
  })
  it('formats the long date', () =>
    expect(formatLongToday(at(2026, 11, 21))).toBe('Saturday, 21 Nov 2026'))
})

describe('relativeTime', () => {
  const now = at(2026, 11, 21, 15, 0)
  it('shows hours for today', () =>
    expect(relativeTime(at(2026, 11, 21, 13, 0).toISOString(), now)).toBe('2h ago'))
  it('shows minutes within the hour', () =>
    expect(relativeTime(at(2026, 11, 21, 14, 30).toISOString(), now)).toBe('30m ago'))
  it('says Yesterday', () =>
    expect(relativeTime(at(2026, 11, 20, 23, 0).toISOString(), now)).toBe('Yesterday'))
  it('counts days', () =>
    expect(relativeTime(at(2026, 11, 18, 9, 0).toISOString(), now)).toBe('3 days ago'))
  it('shows the date after a week', () =>
    expect(relativeTime(at(2026, 11, 1, 9, 0).toISOString(), now)).toBe('01 Nov 2026'))
})

describe('today', () => {
  it('uses the local date just before midnight', () =>
    expect(today(at(2026, 11, 21, 23, 59))).toBe('2026-11-21'))
  it('uses the local date just after midnight', () =>
    expect(today(at(2026, 11, 22, 0, 1))).toBe('2026-11-22'))
})

describe('addDays', () => {
  it('crosses month and year ends', () => {
    expect(addDays('2026-11-21', 30)).toBe('2026-12-21')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('greeting', () => {
  it('changes with the time of day and has no exclamation mark', () => {
    expect(greeting(at(2026, 11, 21, 5))).toBe('Good morning.')
    expect(greeting(at(2026, 11, 21, 13))).toBe('Good afternoon.')
    expect(greeting(at(2026, 11, 21, 19))).toBe('Good evening.')
  })
})

describe('timestampForDay', () => {
  it('keeps the picked local day and the current local time', () => {
    const stamp = timestampForDay('2026-11-20', at(2026, 11, 21, 14, 5))
    const back = new Date(stamp)
    expect([
      back.getFullYear(),
      back.getMonth() + 1,
      back.getDate(),
      back.getHours(),
      back.getMinutes(),
    ]).toEqual([2026, 11, 20, 14, 5])
  })
})
