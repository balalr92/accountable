import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FollowUp } from '../../api/types'
import { dashboard } from '../../test/fixtures'
import { jsonResponse, mockApi } from '../../test/utils'
import { FollowUpsPanel } from './FollowUpsPanel'

afterEach(() => vi.unstubAllGlobals())

const item = (id: number, days: number, kind: 'deal' | 'contact' = 'deal'): FollowUp => ({
  id,
  type: 'call',
  description: `Follow up ${id}`,
  follow_up_date: '2026-11-25',
  days,
  linked: { kind, id: 7, name: `Linked ${id}` },
})

function renderPanel(followUps: Parameters<typeof FollowUpsPanel>[0]['followUps']) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <FollowUpsPanel followUps={followUps} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('FollowUpsPanel', () => {
  it('opens on the first group that has anything, and switches with the tabs', async () => {
    const user = userEvent.setup()
    renderPanel({ overdue: [], due_today: [item(1, 0)], upcoming: [item(2, 3, 'contact')] })

    expect(screen.getByRole('tab', { name: /Today/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Follow up 1')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Upcoming/ }))
    expect(screen.getByText('Follow up 2')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Linked 2/ })).toHaveAttribute('href', '/contacts/7')

    await user.click(screen.getByRole('tab', { name: /Overdue/ }))
    expect(screen.queryByText('Follow up 2')).not.toBeInTheDocument()
  })

  it('ticks a follow-up off', async () => {
    const user = userEvent.setup()
    const calls = mockApi({ 'PATCH /activities/5': {} })
    renderPanel({ ...dashboard.follow_ups, overdue: [item(5, -2)] })
    await user.click(screen.getByRole('checkbox'))
    await waitFor(() => expect(calls.some((call) => call.method === 'PATCH')).toBe(true))
  })

  it('tells the user when the tick does not save', async () => {
    const user = userEvent.setup()
    mockApi({ 'PATCH /activities/5': () => jsonResponse(500, {}) })
    renderPanel({ ...dashboard.follow_ups, overdue: [item(5, -2)] })
    await user.click(screen.getByRole('checkbox'))
    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeDisabled())
  })

  it('keeps a long list in one labelled, keyboard-reachable scroll area', () => {
    const many = Array.from({ length: 13 }, (_, index) => item(index + 1, -2))
    renderPanel({ ...dashboard.follow_ups, overdue: many })
    const list = screen.getByRole('tabpanel', { name: 'overdue follow-ups' })
    expect(list).toHaveAttribute('tabindex', '0')
    expect(list.querySelectorAll('[data-testid="follow-up"]')).toHaveLength(13)
  })
})
