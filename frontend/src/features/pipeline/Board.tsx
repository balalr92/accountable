import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type Announcements,
  type KeyboardCoordinateGetter,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useMemo, useRef, useState } from 'react'
import type { Board as BoardData, Card, MoveRequest } from '../../api/types'
import { isOpenStage, STAGES, type Stage } from '../../lib/stages'
import { useNewDeal } from '../deals/NewDealContext'
import { itemsFromBoard, neighbours, type Items } from './boardMath'
import styles from './Board.module.css'
import { ClosedColumn } from './ClosedColumn'
import { DealCard } from './DealCard'
import { ReopenPrompt } from './ReopenPrompt'
import { StageColumn } from './StageColumn'
import { useBoardMove } from './useBoardMove'
import { useJustDropped } from './useJustDropped'

const COLUMN_PREFIX = 'col:'
const columnId = (id: UniqueIdentifier) =>
  typeof id === 'string' && id.startsWith(COLUMN_PREFIX)
    ? (id.slice(COLUMN_PREFIX.length) as Stage)
    : null

interface PendingReopen {
  id: number
  name: string
  request: MoveRequest
  index: number
}

export function Board({ board }: { board: BoardData }) {
  const cards = useMemo(
    () => new Map<number, Card>(board.columns.flatMap((c) => c.cards).map((c) => [c.id, c])),
    [board],
  )
  const [items, setItems] = useState<Items>(() => itemsFromBoard(board))
  const [activeId, setActiveId] = useState<number | null>(null)
  const [reopen, setReopen] = useState<PendingReopen | null>(null)
  const origin = useRef<{ stage: Stage; index: number } | null>(null)
  const { markDrop, justDropped } = useJustDropped()
  const move = useBoardMove()
  const { openNewDeal } = useNewDeal()

  // Follow the server's board unless a drag or the reopen prompt is in progress.
  const [followed, setFollowed] = useState({ board, activeId, reopen })
  if (followed.board !== board || followed.activeId !== activeId || followed.reopen !== reopen) {
    setFollowed({ board, activeId, reopen })
    if (activeId === null && !reopen) setItems(itemsFromBoard(board))
  }

  /** Left and Right go to the next column's top; Up and Down use the sortable default. */
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight')
      return sortableKeyboardCoordinates(event, args)
    event.preventDefault()
    const current = findStage(args.active ?? '')
    if (!current) return undefined
    const names = STAGES.map((s) => s.name)
    const target = names[names.indexOf(current) + (event.code === 'ArrowRight' ? 1 : -1)]
    const rect = target && args.context.droppableRects.get(`${COLUMN_PREFIX}${target}`)
    return rect ? { x: rect.left, y: rect.top } : undefined
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  )

  function findStage(id: UniqueIdentifier): Stage | undefined {
    return columnId(id) ?? STAGES.find((s) => items[s.name].includes(id as number))?.name
  }

  const collisionDetection: CollisionDetection = (args) => {
    // A pointer drag only counts what is under the pointer. Falling back to the card's rectangle while the
    // pointer is in the gap between two columns made the card hop back and forth until React gave up.
    // The rectangle is for the keyboard, which has no pointer.
    const hits = args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args)
    let overId = getFirstCollision(hits, 'id')
    if (overId === null) return []
    const stage = columnId(overId)
    if (stage && items[stage].length > 0) {
      const inColumn = args.droppableContainers.filter(
        (c) => c.id !== overId && items[stage].includes(c.id as number),
      )
      overId = closestCenter({ ...args, droppableContainers: inColumn })[0]?.id ?? overId
    }
    return [{ id: overId }]
  }

  function onDragStart({ active }: { active: { id: UniqueIdentifier } }) {
    const id = Number(active.id)
    const stage = findStage(id)!
    origin.current = { stage, index: items[stage].indexOf(id) }
    setActiveId(id)
  }

  function onDragOver({ active, over }: DragOverEvent) {
    if (!over) return
    const from = findStage(active.id)
    const to = findStage(over.id)
    if (!from || !to || from === to) return
    setItems((current) => {
      const overItems = current[to]
      const overIndex = overItems.indexOf(over.id as number)
      const below =
        over.rect &&
        active.rect.current.translated &&
        active.rect.current.translated.top > over.rect.top + over.rect.height
      const index =
        columnId(over.id) || overIndex < 0 ? overItems.length : overIndex + (below ? 1 : 0)
      return {
        ...current,
        [from]: current[from].filter((id) => id !== active.id),
        [to]: [...overItems.slice(0, index), active.id as number, ...overItems.slice(index)],
      }
    })
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    const id = Number(active.id)
    const start = origin.current
    const stage = findStage(id)
    setActiveId(null)
    origin.current = null
    markDrop()
    if (!over || !stage || !start) return setItems(itemsFromBoard(board))

    let ids = items[stage]
    const overStage = findStage(over.id)
    if (overStage === stage && !columnId(over.id)) {
      const oldIndex = ids.indexOf(id)
      const newIndex = ids.indexOf(Number(over.id))
      if (oldIndex !== newIndex && newIndex >= 0) ids = arrayMove(ids, oldIndex, newIndex)
    }
    if (!isOpenStage(stage)) ids = [id, ...ids.filter((x) => x !== id)] // Won and Lost drops go to the top
    const index = ids.indexOf(id)
    setItems((current) => ({ ...current, [stage]: ids }))
    if (stage === start.stage && index === start.index) return

    const request: MoveRequest = { stage, ...neighbours(ids, index) }
    const name = cards.get(id)?.name ?? 'this deal'
    if (!isOpenStage(start.stage) && isOpenStage(stage)) setReopen({ id, name, request, index })
    else move.mutate({ id, request, index })
  }

  /** "Negotiation, position 2 of 5" for a card over a column. */
  function place(activeKey: UniqueIdentifier, overKey?: UniqueIdentifier): string | null {
    const stage = overKey === undefined ? undefined : findStage(overKey)
    if (!stage) return null
    const position = Math.max(1, items[stage].indexOf(Number(activeKey)) + 1)
    return `${stage}, position ${position} of ${items[stage].length}`
  }
  const nameOf = (key: UniqueIdentifier) => cards.get(Number(key))?.name

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => {
      const where = place(active.id, over?.id)
      return where
        ? `${nameOf(active.id)} is over ${where}`
        : `${nameOf(active.id)} is not over a column.`
    },
    onDragEnd: ({ active, over }) => {
      const where = place(active.id, over?.id)
      return where
        ? `Moved ${nameOf(active.id)} to ${where}`
        : `${nameOf(active.id)} was dropped outside a column.`
    },
    onDragCancel: ({ active }) => `Cancelled. ${nameOf(active.id)} stays where it was.`,
  }

  const activeCard = activeId === null ? null : cards.get(activeId)
  const activeStage = activeId === null ? null : findStage(activeId)
  const byStage = new Map(board.columns.map((c) => [c.stage, c]))

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null)
          setItems(itemsFromBoard(board))
        }}
        accessibility={{ announcements }}
      >
        <div className={styles.board}>
          {(['New', 'Qualified', 'Proposal', 'Negotiation'] as Stage[]).map((stage) => (
            <StageColumn
              key={stage}
              column={byStage.get(stage)!}
              ids={items[stage]}
              cards={cards}
              justDragged={justDropped}
              onAdd={() => openNewDeal({ stage })}
            />
          ))}
          <div className={styles.stack}>
            {(['Won', 'Lost'] as Stage[]).map((stage) => (
              <ClosedColumn
                key={stage}
                column={byStage.get(stage)!}
                ids={items[stage]}
                cards={cards}
                justDragged={justDropped}
                onAdd={() => openNewDeal({ stage })}
              />
            ))}
          </div>
        </div>
        <DragOverlay>
          {activeCard && activeStage ? (
            <DealCard card={activeCard} stage={activeStage} lifted />
          ) : null}
        </DragOverlay>
      </DndContext>
      {reopen && (
        <ReopenPrompt
          dealName={reopen.name}
          onCancel={() => setReopen(null)}
          onReopen={(closeDate) => {
            move.mutate({
              id: reopen.id,
              request: { ...reopen.request, close_date: closeDate },
              index: reopen.index,
            })
            setReopen(null)
          }}
        />
      )}
    </>
  )
}
