/** A small typed fetch wrapper: adds `today` to every request and turns a 422 into field errors. */

import { today } from '../lib/dates'

export type QueryValue = string | number | boolean | null | undefined | (string | number)[]
export type Query = Record<string, QueryValue>

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fieldErrors: Record<string, string> = {},
    public formError: string | null = null,
  ) {
    super(message)
  }
}

interface Detail {
  loc?: (string | number)[]
  msg?: string
  type?: string
}

function cleanMessage(item: Detail): string {
  if (item.type === 'missing') return 'This field is required'
  const message = item.msg ?? 'Not valid'
  if (item.type === 'string_too_short') return 'This field is required'
  if (item.type === 'value_error' && message.startsWith('Value error, '))
    return message.slice('Value error, '.length)
  return message
}

/** Maps FastAPI's 422 `detail` list to messages under their fields. */
export function readFieldErrors(detail: unknown): Pick<ApiError, 'fieldErrors' | 'formError'> {
  const fieldErrors: Record<string, string> = {}
  let formError: string | null = null
  if (Array.isArray(detail)) {
    for (const item of detail as Detail[]) {
      const field = item.loc && item.loc.length > 1 ? String(item.loc[1]) : null
      if (field) fieldErrors[field] ??= cleanMessage(item)
      else formError ??= cleanMessage(item)
    }
  }
  return { fieldErrors, formError }
}

function buildUrl(path: string, query: Query = {}): string {
  const params = new URLSearchParams({ today: today() })
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    for (const one of Array.isArray(value) ? value : [value]) params.append(key, String(one))
  }
  return `/api${path}?${params}`
}

export async function request<T>(
  method: string,
  path: string,
  options: { query?: Query; body?: unknown } = {},
): Promise<T> {
  const response = await fetch(buildUrl(path, options.query), {
    method,
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  if (response.status === 204) return undefined as T
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const { fieldErrors, formError } = readFieldErrors(payload?.detail)
    const message =
      typeof payload?.detail === 'string' ? payload.detail : `Request failed (${response.status})`
    throw new ApiError(response.status, message, fieldErrors, formError)
  }
  return payload as T
}

export const get = <T>(path: string, query?: Query) => request<T>('GET', path, { query })
export const post = <T>(path: string, body?: unknown) =>
  request<T>('POST', path, { body: body ?? {} })
export const patch = <T>(path: string, body: unknown) => request<T>('PATCH', path, { body })
export const remove = (path: string) => request<void>('DELETE', path)
