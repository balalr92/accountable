import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'

export interface Call {
  method: string
  path: string
  query: URLSearchParams
  body: unknown
}

type Handler = (call: Call) => unknown

/** Replaces fetch with canned answers keyed by "METHOD /path". Returns every call made. */
export function mockApi(handlers: Record<string, Handler | unknown>) {
  const calls: Call[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input, 'http://localhost')
      const call: Call = {
        method: init?.method ?? 'GET',
        path: url.pathname.replace(/^\/api/, ''),
        query: url.searchParams,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      }
      calls.push(call)
      const handler = handlers[`${call.method} ${call.path}`]
      if (handler === undefined)
        return jsonResponse(404, { detail: `no mock for ${call.method} ${call.path}` })
      const result = typeof handler === 'function' ? (handler as Handler)(call) : handler
      if (result instanceof Response) return result
      return jsonResponse(200, result)
    }),
  )
  return calls
}

export const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

export function page<T>(items: T[]) {
  return { items, total: items.length, page: 1, page_size: 25 }
}

export function renderWithProviders(ui: ReactElement, route = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}
