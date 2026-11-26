import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { post } from '../../api/client'
import { invalidateAll } from '../../api/invalidate'
import type { Board, MoveRequest, MoveResult } from '../../api/types'
import { messages } from '../../lib/messages'
import { applyMove } from './boardMath'

interface Move {
  id: number
  request: MoveRequest
  /** Where the card now sits in its column, for the optimistic update. */
  index: number
}

const KEY = ['pipeline']

/**
 * Optimistic move (R-25, K8): cancel in-flight board queries, change the cached board,
 * roll back on error, and replace the totals with the server's on success.
 */
export function useBoardMove() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, request }: Move) => post<MoveResult>(`/deals/${id}/move`, request),
    onMutate: async ({ id, request, index }) => {
      await client.cancelQueries({ queryKey: KEY })
      const previous = client.getQueryData<Board>(KEY)
      if (previous)
        client.setQueryData(KEY, applyMove(previous, id, request.stage, index, request.close_date))
      return { previous }
    },
    onError: (_error, _move, context) => {
      if (context?.previous) client.setQueryData(KEY, context.previous)
      toast.error(messages.moveFailed)
    },
    onSuccess: (result) => {
      client.setQueryData<Board>(KEY, (board) => {
        if (!board) return board
        const totals = new Map(result.columns.map((column) => [column.stage, column]))
        return {
          columns: board.columns.map((column) => ({ ...column, ...totals.get(column.stage) })),
          board: result.board,
        }
      })
    },
    onSettled: () => invalidateAll(client),
  })
}
