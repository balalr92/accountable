import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { contact, deal, organization } from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { jsonResponse, mockApi, page } from '../../test/utils'

afterEach(() => vi.unstubAllGlobals())

const lists = {
  'GET /contacts': page([contact]),
  'GET /deals': page([deal]),
  'GET /organizations': page([organization]),
}

describe('contacts list', () => {
  it('lists the contacts and filters them by status', async () => {
    const user = userEvent.setup()
    const calls = mockApi(lists)
    renderApp('/contacts')

    expect(await screen.findByText('Dana Reyes')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Customer' }))
    await waitFor(() =>
      expect(calls.some((call) => call.query.getAll('status').includes('customer'))).toBe(true),
    )
    expect(screen.getByRole('button', { name: 'Customer' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('searches after typing, sorts by a column heading and pages', async () => {
    const user = userEvent.setup()
    const calls = mockApi({
      ...lists,
      'GET /contacts': () => ({ items: [contact], total: 60, page: 1, page_size: 25 }),
    })
    renderApp('/contacts')
    await screen.findByText('Dana Reyes')

    await user.type(screen.getByRole('searchbox', { name: 'Search contacts' }), 'dana')
    await waitFor(() => expect(calls.some((call) => call.query.get('q') === 'dana')).toBe(true))

    await user.click(screen.getByRole('button', { name: /^Name/ }))
    await waitFor(() => expect(calls.some((call) => call.query.get('sort') === 'name')).toBe(true))

    await user.click(screen.getByRole('button', { name: 'Next' }))
    await waitFor(() => expect(calls.some((call) => call.query.get('page') === '2')).toBe(true))
    await user.selectOptions(screen.getByRole('combobox', { name: /per page|rows/i }), '50')
    await waitFor(() =>
      expect(calls.some((call) => call.query.get('page_size') === '50')).toBe(true),
    )
  })

  it('says so when the list cannot load', async () => {
    mockApi({ 'GET /contacts': () => jsonResponse(500, { detail: 'boom' }) })
    renderApp('/contacts')
    expect(await screen.findByText(/Couldn.t load contacts/)).toBeInTheDocument()
  })

  it('opens the form to add, and to edit, a contact', async () => {
    const user = userEvent.setup()
    mockApi({ ...lists, 'GET /organizations': page([organization]) })
    renderApp('/contacts')
    await screen.findByText('Dana Reyes')

    await user.click(screen.getByRole('button', { name: 'New contact' }))
    expect(await screen.findByRole('dialog', { name: 'New contact' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(screen.getByRole('button', { name: 'Edit contact' }))
    expect(await screen.findByRole('dialog', { name: 'Edit contact' })).toBeInTheDocument()
  })

  it('asks before deleting, then deletes', async () => {
    const user = userEvent.setup()
    const calls = mockApi({
      ...lists,
      'GET /contacts/2/delete-impact': { activities: 2, deals: 1 },
      'DELETE /contacts/2': new Response(null, { status: 204 }),
    })
    renderApp('/contacts')
    await screen.findByText('Dana Reyes')

    await user.click(screen.getByRole('button', { name: 'Delete contact' }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/2 activities will be deleted/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Delete contact' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'DELETE')).toBe(true))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('tells the user when the delete fails', async () => {
    const user = userEvent.setup()
    mockApi({
      ...lists,
      'GET /contacts/2/delete-impact': { activities: 0, deals: 0 },
      'DELETE /contacts/2': () => jsonResponse(500, { detail: 'boom' }),
    })
    renderApp('/contacts')
    await screen.findByText('Dana Reyes')
    await user.click(screen.getByRole('button', { name: 'Delete contact' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete contact' }))
    expect((await screen.findAllByText(/couldn.t delete|try again/i)).length).toBeGreaterThan(0)
  })

  it('tells the user when the delete impact cannot be fetched', async () => {
    const user = userEvent.setup()
    mockApi({ ...lists, 'GET /contacts/2/delete-impact': () => jsonResponse(500, {}) })
    renderApp('/contacts')
    await screen.findByText('Dana Reyes')
    await user.click(screen.getByRole('button', { name: 'Delete contact' }))
    expect((await screen.findAllByText(/couldn.t delete|try again/i)).length).toBeGreaterThan(0)
  })
})

describe('deals list', () => {
  it('lists the deals and filters by stage and lateness', async () => {
    const user = userEvent.setup()
    const calls = mockApi(lists)
    renderApp('/deals')

    expect(await screen.findByText('Fleet tracking')).toBeInTheDocument()
    await user.selectOptions(screen.getByRole('combobox', { name: 'Stage' }), 'Won')
    await waitFor(() =>
      expect(calls.some((call) => call.query.getAll('stage').includes('Won'))).toBe(true),
    )
    await user.click(screen.getByRole('checkbox', { name: 'Late only' }))
    await waitFor(() => expect(calls.some((call) => call.query.get('late') === 'true')).toBe(true))
  })

  it('opens the deal form to add and to edit', async () => {
    const user = userEvent.setup()
    mockApi({ ...lists })
    renderApp('/deals')
    await screen.findByText('Fleet tracking')

    await user.click(screen.getAllByRole('button', { name: 'New deal' })[1])
    expect(await screen.findByRole('dialog', { name: 'New deal' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Edit deal' }))
    expect(await screen.findByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument()
  })

  it('opens a deal from its row', async () => {
    const user = userEvent.setup()
    mockApi({
      ...lists,
      'GET /deals/3': { ...deal, organization: null, contact: null, timeline: [] },
    })
    renderApp('/deals')
    await user.click(await screen.findByText('Fleet tracking'))
    expect(await screen.findByRole('heading', { name: 'Fleet tracking' })).toBeInTheDocument()
  })
})

describe('organizations list', () => {
  it('lists the organizations, adds, edits and deletes one', async () => {
    const user = userEvent.setup()
    const calls = mockApi({
      ...lists,
      'GET /organizations/1/delete-impact': { contacts: 1, deals: 1 },
      'DELETE /organizations/1': new Response(null, { status: 204 }),
    })
    renderApp('/organizations')
    expect(await screen.findByText('Northwind')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'New organization' }))
    expect(await screen.findByRole('dialog', { name: 'New organization' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(screen.getByRole('button', { name: 'Edit organization' }))
    expect(await screen.findByRole('dialog', { name: 'Edit organization' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(screen.getByRole('button', { name: 'Delete organization' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete organization' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'DELETE')).toBe(true))
  })
})
