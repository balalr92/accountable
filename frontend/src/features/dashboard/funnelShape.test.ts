import { describe, expect, it } from 'vitest'
import { funnelShape, slicePath } from './funnelShape'

const rows = [
  { stage: 'New', value: 1000, deals: 10 },
  { stage: 'Qualified', value: 800, deals: 8 },
  { stage: 'Proposal', value: 400, deals: 4 },
  { stage: 'Negotiation', value: 200, deals: 2 },
  { stage: 'Won', value: 100, deals: 1 },
]

describe('funnelShape', () => {
  it("makes each piece's top its value over New's and its bottom the next piece's top", () => {
    const slices = funnelShape(rows)
    expect(slices.map((s) => s.top)).toEqual([1, 0.8, 0.4, 0.2, 0.1])
    expect(slices.map((s) => s.bottom)).toEqual([0.8, 0.4, 0.2, 0.1, 0.1])
  })

  it('makes Won a rectangle', () => {
    const won = funnelShape(rows).at(-1)!
    expect(won.top).toBe(won.bottom)
  })

  it('reports the share kept from the stage above', () => {
    expect(funnelShape(rows).map((s) => s.kept)).toEqual([null, 80, 50, 50, 50])
  })

  it('does not produce NaN when values are zero', () => {
    const empty = funnelShape(rows.map((row) => ({ ...row, value: 0, deals: 0 })))
    for (const slice of empty) {
      expect(Number.isNaN(slice.top) || Number.isNaN(slice.bottom)).toBe(false)
      expect(slice.kept === null || Number.isFinite(slice.kept)).toBe(true)
    }
    expect(funnelShape([])).toEqual([])
  })

  it('draws a path centred on cx', () => {
    expect(slicePath({ top: 1, bottom: 0.5 }, 200, 100, 0, 40)).toBe('M0 0 L200 0 L150 40 L50 40 Z')
  })
})
