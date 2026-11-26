import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockApi, page } from '../../test/utils'
import { contact, dashboard, deal, organization } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'

afterEach(() => vi.unstubAllGlobals())

describe('the dashboard', () => {
  it('shows the revenue, the funnel, the follow-ups and the recent activity', async () => {
    mockApi({ 'GET /dashboard': dashboard })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Pipeline funnel' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Won and lost' })).toBeInTheDocument()
    expect(screen.getByText('Send the contract')).toBeInTheDocument()
    expect(screen.getByText('Walked through the proposal')).toBeInTheDocument()
  })

  it('says so when the dashboard cannot load', async () => {
    mockApi({ 'GET /dashboard': () => jsonResponse(500, { detail: 'boom' }) })
    renderApp('/')
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })

  it('moves between the pages from the top bar', async () => {
    const user = userEvent.setup()
    mockApi({
      'GET /dashboard': dashboard,
      'GET /deals': page([deal]),
      'GET /contacts': page([contact]),
      'GET /organizations': page([organization]),
    })
    renderApp('/')
    await screen.findByRole('heading', { name: 'Dashboard' })

    const nav = screen.getByRole('navigation', { name: 'Main' })
    await user.click(within(nav).getByRole('link', { name: 'Deals' }))
    expect(await screen.findByRole('heading', { name: 'Deals' })).toBeInTheDocument()
    await user.click(within(nav).getByRole('link', { name: 'Contacts' }))
    expect(await screen.findByRole('heading', { name: 'Contacts' })).toBeInTheDocument()
    await user.click(within(nav).getByRole('link', { name: 'Organizations' }))
    expect(await screen.findByRole('heading', { name: 'Organizations' })).toBeInTheDocument()
  })

  it('opens the new deal form from the top bar', async () => {
    const user = userEvent.setup()
    mockApi({ 'GET /dashboard': dashboard, 'GET /organizations': page([organization]) })
    renderApp('/')
    await user.click(await screen.findByRole('button', { name: 'New deal' }))
    expect(await screen.findByRole('dialog', { name: 'New deal' })).toBeInTheDocument()
  })
})
