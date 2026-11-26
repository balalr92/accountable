import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { board, dealDetail } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { jsonResponse, mockApi, page } from '../../test/utils'

afterEach(() => vi.unstubAllGlobals())

function pipelineApi(extra: Record<string, unknown> = {}) {
  return mockApi({
    'GET /pipeline': board,
    'GET /deals': page([]),
    'GET /organizations': page([]),
    ...extra,
  })
}

describe('pipeline page', () => {
  it('shows a column for every stage with its cards and totals', async () => {
    pipelineApi()
    renderApp('/pipeline')

    expect(await screen.findByRole('region', { name: 'New column' })).toBeInTheDocument()
    for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
      expect(screen.getByRole('region', { name: `${stage} column` })).toBeInTheDocument()
    expect(screen.getByTestId('count-New')).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: 'Depot rollout, New' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Renewal, Won' })).toBeInTheDocument()
  })

  it('says so when the board cannot load', async () => {
    mockApi({ 'GET /pipeline': () => jsonResponse(500, { detail: 'boom' }) })
    renderApp('/pipeline')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('opens the deal form at the column the Add deal button belongs to', async () => {
    const user = userEvent.setup()
    pipelineApi()
    renderApp('/pipeline')
    await screen.findByRole('region', { name: 'New column' })
    await user.click(screen.getAllByRole('button', { name: 'Add deal' })[1])
    expect(await screen.findByRole('dialog', { name: 'New deal' })).toBeInTheDocument()
    expect(screen.getByLabelText('Stage')).toHaveValue('Qualified')
  })

  it('opens a deal when its card is clicked or Enter is pressed', async () => {
    const user = userEvent.setup()
    pipelineApi({ 'GET /deals/11': { ...dealDetail, id: 11, name: 'Depot rollout' } })
    renderApp('/pipeline')
    const card = await screen.findByRole('button', { name: 'Depot rollout, New' })
    card.focus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Depot rollout' })).toBeInTheDocument()
  })

  it('opens a deal from a click on its card', async () => {
    const user = userEvent.setup()
    pipelineApi({ 'GET /deals/11': { ...dealDetail, id: 11, name: 'Depot rollout' } })
    renderApp('/pipeline')
    await user.click(await screen.findByRole('button', { name: 'Depot rollout, New' }))
    expect(await screen.findByRole('heading', { name: 'Depot rollout' })).toBeInTheDocument()
  })

  it('cancels a keyboard drag with Escape and moves nothing', async () => {
    const user = userEvent.setup()
    const calls = pipelineApi()
    renderApp('/pipeline')
    const card = await screen.findByRole('button', { name: 'Depot rollout, New' })
    card.focus()
    await user.keyboard(' ')
    await user.keyboard('{ArrowRight}')
    await user.keyboard('{Escape}')
    expect(calls.some((call) => call.method === 'POST')).toBe(false)
  })
})
