/** Query and mutation hooks shared by organizations, contacts and deals. */

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ListState } from '../lib/listParams'
import { get, patch, post, remove, type Query } from './client'
import { invalidateAll } from './invalidate'
import type { DeleteImpact, Duplicate, Page } from './types'

export function listQuery(state: ListState, extra: Query = {}): Query {
  return {
    q: state.q,
    sort: state.sort,
    order: state.sort ? state.order : undefined,
    page: state.page,
    page_size: state.pageSize,
    ...state.filters,
    ...extra,
  }
}

export function makeResource<Row, Detail, Body = Record<string, unknown>>(path: string) {
  const base = `/${path}`
  return {
    path,
    list: (query: Query) => get<Page<Row>>(base, query),
    useList: (query: Query) =>
      useQuery({
        queryKey: [path, 'list', query],
        queryFn: () => get<Page<Row>>(base, query),
        placeholderData: keepPreviousData,
      }),
    useDetail: (id: number | null) =>
      useQuery({
        queryKey: [path, 'detail', id],
        queryFn: () => get<Detail>(`${base}/${id}`),
        enabled: id !== null,
      }),
    useCreate: () => {
      const client = useQueryClient()
      return useMutation({
        mutationFn: (body: Body) => post<Row>(base, body),
        onSuccess: () => invalidateAll(client),
      })
    },
    useUpdate: () => {
      const client = useQueryClient()
      return useMutation({
        mutationFn: ({ id, body }: { id: number; body: Partial<Body> }) =>
          patch<Row>(`${base}/${id}`, body),
        onSuccess: () => invalidateAll(client),
      })
    },
    useDelete: () => {
      const client = useQueryClient()
      return useMutation({
        mutationFn: (id: number) => remove(`${base}/${id}`),
        onSuccess: (_result, id) => invalidateAll(client, [path, 'detail', id]),
      })
    },
    deleteImpact: (id: number) => get<DeleteImpact>(`${base}/${id}/delete-impact`),
    duplicates: (query: Query) => get<Duplicate[]>(`${base}/duplicates`, query),
  }
}
