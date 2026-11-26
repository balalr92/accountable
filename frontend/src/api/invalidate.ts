import type { QueryClient } from '@tanstack/react-query'

/**
 * Every list, record page, the board and the dashboard can show a changed record
 * (names, counts, totals, follow-ups), so a write refreshes whatever is on screen (R-24, R-26).
 * `except` is a query that must not refetch, such as the page of a record that was just deleted.
 */
const ROOTS = ['organizations', 'contacts', 'deals', 'pipeline', 'dashboard'] as const

export function invalidateAll(client: QueryClient, except?: readonly unknown[]) {
  const skip = (key: readonly unknown[]) =>
    !!except && except.every((part, index) => key[index] === part)
  return Promise.all(
    ROOTS.map((root) =>
      client.invalidateQueries({ queryKey: [root], predicate: (query) => !skip(query.queryKey) }),
    ),
  )
}
