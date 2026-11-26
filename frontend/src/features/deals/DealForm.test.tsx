import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Deal } from '../../api/types'
import { addDays, today } from '../../lib/dates'
import { jsonResponse, mockApi, page, renderWithProviders } from '../../test/utils'
import { DealForm } from './DealForm'

afterEach(() => vi.unstubAllGlobals())

const deal: Deal = {
  id: 9,
  name: 'Fleet tracking',
  organization_id: 1,
  organization_name: 'Northwind',
  contact_id: null,
  contact_name: null,
  stage: 'Proposal',
  value: 48000,
  probability: 40,
  expected_revenue: 19200,
  close_date: addDays(today(), 30),
  is_late: false,
  position: 1,
}
const saved = { ...deal }

function setup(
  props: { deal: Deal | null; stage?: 'Qualified' },
  extra: Record<string, unknown> = {},
) {
  const calls = mockApi({
    'POST /deals': saved,
    'PATCH /deals/9': saved,
    'GET /organizations': page([{ id: 1, name: 'Northwind', industry: null }]),
    'GET /organizations/1': { id: 1, name: 'Northwind', contacts: [] },
    'GET /contacts': page([]),
    ...extra,
  })
  const onClose = vi.fn()
  renderWithProviders(<DealForm {...props} onClose={onClose} />)
  return { calls, onClose, user: userEvent.setup() }
}

const bodyOf = (calls: ReturnType<typeof mockApi>, method: string) =>
  calls.find((c) => c.method === method)?.body as Record<string, unknown>

describe('DealForm', () => {
  it('fills the usual probability when the stage changes and says so', async () => {
    const { user } = setup({ deal })
    await user.selectOptions(screen.getByLabelText('Stage'), 'Negotiation')
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('60')
    expect(screen.getByText('Usual for Negotiation: 60%')).toBeInTheDocument()
  })

  it('starts a deal added from a column at that stage and its probability', () => {
    setup({ deal: null, stage: 'Qualified' })
    expect(screen.getByLabelText('Stage')).toHaveValue('Qualified')
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('20')
  })

  it('sends a probability the user typed, but not one the form filled in (K6)', async () => {
    const first = setup({ deal })
    await first.user.selectOptions(screen.getByLabelText('Stage'), 'Negotiation')
    await first.user.click(screen.getByRole('button', { name: 'Save deal' }))
    await waitFor(() => expect(first.onClose).toHaveBeenCalled())
    expect(bodyOf(first.calls, 'PATCH')).toMatchObject({ stage: 'Negotiation' })
    expect(bodyOf(first.calls, 'PATCH')).not.toHaveProperty('probability')
  })

  it('keeps a typed probability in the payload', async () => {
    const { calls, onClose, user } = setup({ deal })
    await user.selectOptions(screen.getByLabelText('Stage'), 'Negotiation')
    await user.clear(screen.getByLabelText('Probability (%)'))
    await user.type(screen.getByLabelText('Probability (%)'), '65')
    await user.click(screen.getByRole('button', { name: 'Save deal' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(bodyOf(calls, 'PATCH')).toMatchObject({ stage: 'Negotiation', probability: 65 })
  })

  it('shows the no-organization message above the field and will not save (R-18)', async () => {
    const orphan = { ...deal, organization_id: null, organization_name: null }
    const { calls, user } = setup({ deal: orphan })
    expect(
      screen.getByText('This deal has no organization. Pick one to save it.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save deal' }))
    expect(await screen.findByText('This field is required')).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false)
  })

  it('marks the close date when reopening and blocks the save until it is today or later (R-28)', async () => {
    const won: Deal = { ...deal, stage: 'Won', probability: 100, close_date: addDays(today(), -5) }
    const { calls, onClose, user } = setup({ deal: won })
    await user.selectOptions(screen.getByLabelText('Stage'), 'New')
    expect(screen.getByText('Pick a new close date to reopen this deal.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save deal' }))
    expect(
      await screen.findByText('Pick a new close date of today or later to reopen this deal'),
    ).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false)

    const close = screen.getByLabelText('Close date')
    await user.clear(close)
    await user.type(close, today())
    await user.click(screen.getByRole('button', { name: 'Save deal' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(bodyOf(calls, 'PATCH')).toMatchObject({ stage: 'New', close_date: today() })
  })

  it('lists people at the chosen organization first, then the search results, without repeats', async () => {
    const { user } = setup(
      { deal },
      {
        'GET /organizations/1': {
          id: 1,
          name: 'Northwind',
          contacts: [
            { id: 5, name: 'Dana', job_title: 'Head of Operations' },
            { id: 6, name: 'Eli', job_title: null },
          ],
        },
        'GET /contacts': page([
          { id: 7, name: 'Zed', organization_name: 'Other' },
          { id: 5, name: 'Dana', organization_name: 'Northwind' },
        ]),
      },
    )
    await user.click(screen.getByLabelText('Main contact'))
    const list = await screen.findByRole('listbox')
    await waitFor(() => expect(within(list).getAllByRole('option')).toHaveLength(3))
    const rows = within(list).getAllByRole('option')
    expect(rows.map((row) => row.firstElementChild?.textContent)).toEqual(['Dana', 'Eli', 'Zed'])
    expect(rows[0]).toHaveTextContent('At this organization')
    expect(rows[1]).toHaveTextContent('At this organization')
    expect(rows[2]).not.toHaveTextContent('At this organization')
  })

  it('shows server errors under their fields', async () => {
    const { user } = setup(
      { deal },
      {
        'PATCH /deals/9': () =>
          jsonResponse(422, {
            detail: [
              { loc: ['body', 'close_date'], msg: 'Pick a new close date', type: 'rule_violation' },
            ],
          }),
      },
    )
    await user.click(screen.getByRole('button', { name: 'Save deal' }))
    expect(await screen.findByText('Pick a new close date')).toBeInTheDocument()
  })
})
