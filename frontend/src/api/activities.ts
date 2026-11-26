import { useMutation, useQueryClient } from '@tanstack/react-query'
import { patch, post, remove } from './client'
import { invalidateAll } from './invalidate'
import type { Activity } from './types'

export interface ActivityBody {
  type: 'note' | 'call' | 'email'
  description: string
  occurred_at: string
  contact_id?: number
  deal_id?: number
  follow_up_date?: string | null
}

function useWrite<V>(write: (value: V) => Promise<unknown>) {
  const client = useQueryClient()
  return useMutation({ mutationFn: write, onSuccess: () => invalidateAll(client) })
}

export const useCreateActivity = () =>
  useWrite((body: ActivityBody) => post<Activity>('/activities', body))

export const useUpdateActivity = () =>
  useWrite(
    ({ id, body }: { id: number; body: Partial<ActivityBody> & { follow_up_done?: boolean } }) =>
      patch<Activity>(`/activities/${id}`, body),
  )

export const useDeleteActivity = () => useWrite((id: number) => remove(`/activities/${id}`))
