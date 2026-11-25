import { describe, expect, it } from 'vitest'
import { formatMoney, formatMoneyShort } from './money'

describe('formatMoney', () => {
  it('shows whole dollars with thousands separators', () => {
    expect(formatMoney(48000)).toBe('$48,000')
    expect(formatMoney(1234567)).toBe('$1,234,567')
  })
  it('shows zero', () => expect(formatMoney(0)).toBe('$0'))
  it('never shows a negative', () => expect(formatMoney(-5)).toBe('$0'))
})

describe('formatMoneyShort', () => {
  it('uses k for thousands', () => {
    expect(formatMoneyShort(48000)).toBe('$48k')
    expect(formatMoneyShort(62500)).toBe('$62.5k')
  })
  it('uses M for millions', () => {
    expect(formatMoneyShort(1200000)).toBe('$1.2M')
    expect(formatMoneyShort(1240000)).toBe('$1.24M')
  })
  it('keeps small amounts whole', () => expect(formatMoneyShort(950)).toBe('$950'))
  it('switches to M at the boundary instead of showing $1000k', () => {
    expect(formatMoneyShort(999000)).toBe('$999k')
    expect(formatMoneyShort(999950)).toBe('$1M')
    expect(formatMoneyShort(1000000)).toBe('$1M')
  })
  it('never shows a negative', () => expect(formatMoneyShort(-1)).toBe('$0'))
})
