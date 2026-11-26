/** Pure board maths: neighbours of a drop, and the totals after a move (R-19, R-25). */

import type { Board, Card, Column, Totals } from '../../api/types'
import { isOpenStage, usualProbability, type Stage } from '../../lib/stages'

export type Items = Record<Stage, number[]>

export interface Neighbours {
  /** The card now directly above the dropped card. */
  after_id: number | null
  /** The card now directly below it. */
  before_id: number | null
}

/** `ids` is the column's order with the dropped card already in place at `index`. */
export function neighbours(ids: number[], index: number): Neighbours {
  return { after_id: ids[index - 1] ?? null, before_id: ids[index + 1] ?? null }
}

export const expectedRevenue = (value: number, probability: number) =>
  Math.floor((value * probability + 50) / 100)

export function boardTotals(columns: Column[]): Totals {
  return columns
    .filter((column) => isOpenStage(column.stage))
    .reduce(
      (sum, column) => ({
        count: sum.count + column.count,
        total_value: sum.total_value + column.total_value,
        expected_revenue: sum.expected_revenue + column.expected_revenue,
      }),
      { count: 0, total_value: 0, expected_revenue: 0 },
    )
}

function without(column: Column, card: Card): Column {
  return {
    ...column,
    cards: column.cards.filter((c) => c.id !== card.id),
    count: column.count - 1,
    total_value: column.total_value - card.value,
    expected_revenue: column.expected_revenue - expectedRevenue(card.value, card.probability),
  }
}

function withCard(column: Column, card: Card, index: number): Column {
  const cards = [...column.cards]
  cards.splice(Math.min(index, cards.length), 0, card)
  return {
    ...column,
    cards,
    count: column.count + 1,
    total_value: column.total_value + card.value,
    expected_revenue: column.expected_revenue + expectedRevenue(card.value, card.probability),
  }
}

/** The board after dropping a card at `index` of a column. Moving inside a column keeps totals. */
export function applyMove(
  board: Board,
  cardId: number,
  toStage: Stage,
  index: number,
  closeDate?: string | null,
): Board {
  const from = board.columns.find((column) => column.cards.some((card) => card.id === cardId))
  const card = from?.cards.find((c) => c.id === cardId)
  if (!from || !card) return board

  let columns: Column[]
  if (from.stage === toStage) {
    const cards = from.cards.filter((c) => c.id !== cardId)
    cards.splice(Math.min(index, cards.length), 0, card)
    columns = board.columns.map((column) =>
      column.stage === toStage ? { ...column, cards } : column,
    )
  } else {
    const moved: Card = {
      ...card,
      probability: usualProbability(toStage),
      close_date: closeDate ?? card.close_date,
      is_late: false,
    }
    columns = board.columns.map((column) => {
      if (column.stage === from.stage) return without(column, card)
      if (column.stage === toStage) return withCard(column, moved, index)
      return column
    })
  }
  return { columns, board: boardTotals(columns) }
}

export function itemsFromBoard(board: Board): Items {
  const items = {} as Items
  for (const column of board.columns) items[column.stage] = column.cards.map((card) => card.id)
  return items
}
