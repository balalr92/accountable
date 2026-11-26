import { describe, expect, it } from 'vitest'
import type { Board, Card, Column } from '../../api/types'
import type { Stage } from '../../lib/stages'
import { applyMove, boardTotals, expectedRevenue, neighbours } from './boardMath'

const card = (id: number, value: number, probability: number): Card => ({
  id,
  name: `Deal ${id}`,
  organization_name: 'Acme',
  value,
  probability,
  close_date: '2026-12-01',
  is_late: false,
})

function column(stage: Stage, cards: Card[]): Column {
  return {
    stage,
    cards,
    count: cards.length,
    total_value: cards.reduce((sum, c) => sum + c.value, 0),
    expected_revenue: cards.reduce((sum, c) => sum + expectedRevenue(c.value, c.probability), 0),
  }
}

function withoutCards(column: Column) {
  return Object.fromEntries(Object.entries(column).filter(([key]) => key !== 'cards'))
}

function boardOf(columns: Column[]): Board {
  return { columns, board: boardTotals(columns) }
}

const board = boardOf([
  column('New', [card(1, 10_000, 10)]),
  column('Qualified', []),
  column('Proposal', [card(2, 50_000, 40), card(3, 20_000, 40)]),
  column('Negotiation', [card(4, 30_000, 60)]),
  column('Won', [card(5, 40_000, 100)]),
  column('Lost', []),
])
const find = (b: Board, stage: Stage) => b.columns.find((c) => c.stage === stage)!

describe('neighbours', () => {
  const ids = [10, 11, 12]
  it('has nothing above at the top', () =>
    expect(neighbours(ids, 0)).toEqual({ after_id: null, before_id: 11 }))
  it('has both in the middle', () =>
    expect(neighbours(ids, 1)).toEqual({ after_id: 10, before_id: 12 }))
  it('has nothing below at the bottom', () =>
    expect(neighbours(ids, 2)).toEqual({ after_id: 11, before_id: null }))
  it('has neither in an empty column', () =>
    expect(neighbours([99], 0)).toEqual({ after_id: null, before_id: null }))
})

describe('applyMove', () => {
  it('moves a card between open columns and updates both columns and the board', () => {
    const moved = applyMove(board, 2, 'Negotiation', 0)
    expect(find(moved, 'Proposal')).toMatchObject({
      count: 1,
      total_value: 20_000,
      expected_revenue: 8_000,
    })
    expect(find(moved, 'Negotiation')).toMatchObject({
      count: 2,
      total_value: 80_000,
      expected_revenue: 18_000 + 30_000,
    })
    expect(find(moved, 'Negotiation').cards.map((c) => c.id)).toEqual([2, 4])
    expect(moved.board).toEqual({
      count: 4,
      total_value: 110_000,
      expected_revenue: 1_000 + 8_000 + 48_000,
    })
  })

  it('takes the new stage usual probability', () => {
    const moved = applyMove(board, 2, 'Negotiation', 0)
    expect(find(moved, 'Negotiation').cards[0].probability).toBe(60)
  })

  it('moves an open card to Won, taking it off the board totals', () => {
    const moved = applyMove(board, 4, 'Won', 0)
    expect(find(moved, 'Won')).toMatchObject({ count: 2, total_value: 70_000 })
    expect(find(moved, 'Won').cards.map((c) => c.id)).toEqual([4, 5])
    expect(moved.board).toEqual({
      count: 3,
      total_value: 80_000,
      expected_revenue: 1_000 + 20_000 + 8_000,
    })
  })

  it('reopens a Won card into an open column with its new close date', () => {
    const moved = applyMove(board, 5, 'New', 1, '2026-12-21')
    expect(find(moved, 'New').cards.map((c) => [c.id, c.probability, c.close_date])).toEqual([
      [1, 10, '2026-12-01'],
      [5, 10, '2026-12-21'],
    ])
    expect(moved.board.count).toBe(5)
    expect(find(moved, 'Won')).toMatchObject({ count: 0, total_value: 0 })
  })

  it('reordering inside a column changes the order and leaves every total alone', () => {
    const moved = applyMove(board, 3, 'Proposal', 0)
    expect(find(moved, 'Proposal').cards.map((c) => c.id)).toEqual([3, 2])
    expect(moved.columns.map(withoutCards)).toEqual(board.columns.map(withoutCards))
    expect(moved.board).toEqual(board.board)
  })

  it('ignores a card that is not on the board', () => {
    expect(applyMove(board, 999, 'New', 0)).toBe(board)
  })
})
