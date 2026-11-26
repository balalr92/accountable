import { useQuery } from '@tanstack/react-query'
import { get } from './client'
import type { Board, Dashboard } from './types'

export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => get<Dashboard>('/dashboard') })

export const usePipeline = () =>
  useQuery({ queryKey: ['pipeline'], queryFn: () => get<Board>('/pipeline') })
