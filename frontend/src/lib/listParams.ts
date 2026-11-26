/** A list's search, sort, page and filters live in the URL (R-23). */

import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'

export const PAGE_SIZES = [25, 50, 100] as const
export type PageSize = (typeof PAGE_SIZES)[number]

export interface ListState {
  q: string
  sort: string | null
  order: 'asc' | 'desc'
  page: number
  pageSize: PageSize
  filters: Record<string, string[]>
}

export function readListState(params: URLSearchParams, filterKeys: string[] = []): ListState {
  const size = Number(params.get('page_size'))
  const page = Number(params.get('page'))
  return {
    q: params.get('q') ?? '',
    sort: params.get('sort'),
    order: params.get('order') === 'desc' ? 'desc' : 'asc',
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    pageSize: (PAGE_SIZES as readonly number[]).includes(size) ? (size as PageSize) : 25,
    filters: Object.fromEntries(filterKeys.map((key) => [key, params.getAll(key)])),
  }
}

export type ListPatch = Partial<Omit<ListState, 'filters'>> & { filters?: Record<string, string[]> }

/** Writes a patch into the params; changing search, size or filters goes back to page 1. */
export function writeListState(current: URLSearchParams, patch: ListPatch): URLSearchParams {
  const next = new URLSearchParams(current)
  const resetsPage =
    patch.q !== undefined || patch.pageSize !== undefined || patch.filters !== undefined
  if (patch.q !== undefined) setOrDelete(next, 'q', patch.q)
  if ('sort' in patch) {
    setOrDelete(next, 'sort', patch.sort ?? '')
    setOrDelete(next, 'order', patch.sort && patch.order === 'desc' ? 'desc' : '')
  }
  if (patch.pageSize !== undefined)
    setOrDelete(next, 'page_size', patch.pageSize === 25 ? '' : String(patch.pageSize))
  for (const [key, values] of Object.entries(patch.filters ?? {})) {
    next.delete(key)
    values.forEach((value) => next.append(key, value))
  }
  if (patch.page !== undefined)
    setOrDelete(next, 'page', patch.page === 1 ? '' : String(patch.page))
  else if (resetsPage) next.delete('page')
  return next
}

function setOrDelete(params: URLSearchParams, key: string, value: string) {
  if (value) params.set(key, value)
  else params.delete(key)
}

/** Click cycle for a column heading: ascending, descending, then the default sort. */
export function nextSort(state: Pick<ListState, 'sort' | 'order'>, column: string): ListPatch {
  if (state.sort !== column) return { sort: column, order: 'asc' }
  if (state.order === 'asc') return { sort: column, order: 'desc' }
  return { sort: null, order: 'asc' }
}

export function useListState(filterKeys: string[] = []) {
  const [params, setParams] = useSearchParams()
  const keyList = filterKeys.join(',')
  const state = useMemo(
    () => readListState(params, keyList ? keyList.split(',') : []),
    [params, keyList],
  )
  // react-router's functional setter reads the params of the render it came from, so a caller
  // that is a render behind (the debounced search) would undo a newer change such as a sort.
  const latest = useRef(params)
  useEffect(() => {
    latest.current = params
  }, [params])
  const update = useCallback(
    (patch: ListPatch) => {
      latest.current = writeListState(latest.current, patch)
      setParams(latest.current)
    },
    [setParams],
  )
  return { state, update }
}
