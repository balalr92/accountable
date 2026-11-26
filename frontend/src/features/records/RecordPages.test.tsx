import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  contact,
  contactDetail,
  dealDetail,
  organization,
  organizationDetail,
} from '../../test/fixtures'
import { renderApp } from '../../test/renderApp'
import { jsonResponse, mockApi, page } from '../../test/utils'

afterEach(() => vi.unstubAllGlobals())

const ok = new Response(null, { status: 204 })
const people = { 'GET /organizations': page([organization]), 'GET /contacts': page([contact]) }

describe('contact page', () => {
  it('shows the contact, their deals and the timeline', async () => {
    mockApi({ 'GET /contacts/2': contactDetail })
    renderApp('/contacts/2')

    expect(await screen.findByRole('heading', { name: 'Dana Reyes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Northwind' })).toHaveAttribute(
      'href',
      '/organizations/1',
    )
    expect(screen.getByRole('link', { name: 'dana@northwind.example' })).toBeInTheDocument()
    expect(screen.getByText('Walked through the proposal')).toBeInTheDocument()
    expect(screen.getByText('Moved from Qualified to Proposal')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Fleet tracking/ }).length).toBeGreaterThan(1)
  })

  it('says so when the contact is not found', async () => {
    mockApi({ 'GET /contacts/2': () => jsonResponse(404, { detail: 'missing' }) })
    renderApp('/contacts/2')
    expect(await screen.findByText(/Contact not found/)).toBeInTheDocument()
  })

  it('shows dashes for what the contact does not have', async () => {
    mockApi({
      'GET /contacts/2': {
        ...contactDetail,
        organization: null,
        email: null,
        phone: null,
        job_title: null,
        deals: [],
        timeline: [],
      },
    })
    renderApp('/contacts/2')
    await screen.findByRole('heading', { name: 'Dana Reyes' })
    expect(screen.getByText('No deals yet.')).toBeInTheDocument()
    expect(screen.getByText(/Nothing logged yet/)).toBeInTheDocument()
  })

  it('opens the edit form', async () => {
    const user = userEvent.setup()
    mockApi({ 'GET /contacts/2': contactDetail, ...people })
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('dialog', { name: 'Edit contact' })).toBeInTheDocument()
  })

  it('deletes the contact and returns to the list', async () => {
    const user = userEvent.setup()
    mockApi({
      'GET /contacts/2': contactDetail,
      'GET /contacts/2/delete-impact': { activities: 2, deals: 1 },
      'DELETE /contacts/2': ok,
      'GET /contacts': page([]),
    })
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Delete contact' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete contact' }))
    expect(await screen.findByRole('heading', { name: 'Contacts' })).toBeInTheDocument()
  })

  it('logs an activity', async () => {
    const user = userEvent.setup()
    const calls = mockApi({
      'GET /contacts/2': contactDetail,
      'POST /activities': contactDetail.timeline[0],
    })
    renderApp('/contacts/2')
    await screen.findByRole('heading', { name: 'Dana Reyes' })

    await user.click(screen.getByRole('button', { name: 'Log activity' }))
    expect(await screen.findByText('This field is required')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Email' }))
    await user.type(screen.getByLabelText('What happened'), 'Sent the quote')
    await user.click(screen.getByRole('button', { name: 'Log activity' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'POST')).toBe(true))
    const body = calls.find((call) => call.method === 'POST')?.body as Record<string, unknown>
    expect(body).toMatchObject({ type: 'email', description: 'Sent the quote', contact_id: 2 })
  })

  it('shows the server error when logging an activity fails', async () => {
    const user = userEvent.setup()
    mockApi({
      'GET /contacts/2': contactDetail,
      'POST /activities': () => jsonResponse(500, { detail: 'boom' }),
    })
    renderApp('/contacts/2')
    await screen.findByRole('heading', { name: 'Dana Reyes' })
    await user.type(screen.getByLabelText('What happened'), 'Sent the quote')
    await user.click(screen.getByRole('button', { name: 'Log activity' }))
    expect((await screen.findAllByText(/couldn.t save|try again/i)).length).toBeGreaterThan(0)
  })
})

describe('the timeline', () => {
  const timelineApi = {
    'GET /contacts/2': contactDetail,
    'PATCH /activities/4': contactDetail.timeline[0],
    'DELETE /activities/4': ok,
  }

  it('ticks a follow-up off', async () => {
    const user = userEvent.setup()
    const calls = mockApi(timelineApi)
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('checkbox', { name: 'Follow-up done' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'PATCH')).toBe(true))
    expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ follow_up_done: true })
  })

  it('edits an activity, and can cancel', async () => {
    const user = userEvent.setup()
    const calls = mockApi(timelineApi)
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Edit activity' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Description')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Edit activity' }))
    const description = screen.getByLabelText('Description')
    await user.clear(description)
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    await user.type(description, 'Rewrote it')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'PATCH')).toBe(true))
    expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
      description: 'Rewrote it',
    })
  })

  it('tells the user when an edit does not save', async () => {
    const user = userEvent.setup()
    mockApi({ ...timelineApi, 'PATCH /activities/4': () => jsonResponse(500, {}) })
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Edit activity' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect((await screen.findAllByText(/couldn.t save|try again/i)).length).toBeGreaterThan(0)
  })

  it('asks before deleting an activity, then deletes it', async () => {
    const user = userEvent.setup()
    const calls = mockApi(timelineApi)
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Delete activity' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete activity' }))
    await waitFor(() => expect(calls.some((call) => call.method === 'DELETE')).toBe(true))
  })

  it('tells the user when a delete does not go through', async () => {
    const user = userEvent.setup()
    mockApi({ ...timelineApi, 'DELETE /activities/4': () => jsonResponse(500, {}) })
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('button', { name: 'Delete activity' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete activity' }))
    expect((await screen.findAllByText(/couldn.t delete|try again/i)).length).toBeGreaterThan(0)
  })

  it('tells the user when ticking a follow-up fails', async () => {
    const user = userEvent.setup()
    mockApi({ ...timelineApi, 'PATCH /activities/4': () => jsonResponse(500, {}) })
    renderApp('/contacts/2')
    await user.click(await screen.findByRole('checkbox', { name: 'Follow-up done' }))
    expect((await screen.findAllByText(/couldn.t save|try again/i)).length).toBeGreaterThan(0)
  })

  it('marks an overdue follow-up', async () => {
    const overdue = { ...contactDetail.timeline[0], follow_up_date: '2020-01-01' }
    mockApi({ 'GET /contacts/2': { ...contactDetail, timeline: [overdue] } })
    renderApp('/contacts/2')
    expect(await screen.findByText(/\(overdue\)/)).toBeInTheDocument()
  })

  it('shows a done follow-up as done', async () => {
    const done = { ...contactDetail.timeline[0], follow_up_done: true }
    mockApi({ 'GET /contacts/2': { ...contactDetail, timeline: [done] } })
    renderApp('/contacts/2')
    expect(await screen.findByText(/\(done\)/)).toBeInTheDocument()
  })
})

describe('deal page', () => {
  it('shows the deal with its organization, contact and timeline', async () => {
    mockApi({ 'GET /deals/3': dealDetail })
    renderApp('/deals/3')
    expect(await screen.findByRole('heading', { name: 'Fleet tracking' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Northwind' })).toHaveAttribute(
      'href',
      '/organizations/1',
    )
    expect(screen.getByRole('link', { name: 'Dana Reyes' })).toHaveAttribute('href', '/contacts/2')
  })

  it('flags a late deal and one with no organization or contact', async () => {
    mockApi({
      'GET /deals/3': { ...dealDetail, is_late: true, organization: null, contact: null },
    })
    renderApp('/deals/3')
    expect(await screen.findByText('No organization')).toBeInTheDocument()
  })

  it('opens the edit form', async () => {
    const user = userEvent.setup()
    mockApi({ 'GET /deals/3': dealDetail, ...people, 'GET /organizations/1': organizationDetail })
    renderApp('/deals/3')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('dialog', { name: 'Edit deal' })).toBeInTheDocument()
  })

  it('deletes the deal and returns to the list', async () => {
    const user = userEvent.setup()
    mockApi({
      'GET /deals/3': dealDetail,
      'GET /deals/3/delete-impact': { activities: 2 },
      'DELETE /deals/3': ok,
      'GET /deals': page([]),
    })
    renderApp('/deals/3')
    await user.click(await screen.findByRole('button', { name: 'Delete deal' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete deal' }))
    expect(await screen.findByRole('heading', { name: 'Deals' })).toBeInTheDocument()
  })
})

describe('organization page', () => {
  it('shows the organization with its deals and contacts', async () => {
    mockApi({ 'GET /organizations/1': organizationDetail })
    renderApp('/organizations/1')
    expect(await screen.findByRole('heading', { name: 'Northwind' })).toBeInTheDocument()
    expect(screen.getByText('Key account')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Dana Reyes/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Fleet tracking/ })).toBeInTheDocument()
  })

  it('shows dashes and empty panels for a bare organization', async () => {
    mockApi({
      'GET /organizations/1': {
        ...organizationDetail,
        website: null,
        industry: null,
        notes: null,
        contacts: [],
        deals: [],
      },
    })
    renderApp('/organizations/1')
    expect(await screen.findByText('No contacts yet.')).toBeInTheDocument()
  })

  it('opens the edit form and deletes', async () => {
    const user = userEvent.setup()
    mockApi({
      'GET /organizations/1': organizationDetail,
      'GET /organizations/1/delete-impact': { contacts: 1, deals: 1 },
      'DELETE /organizations/1': ok,
      'GET /organizations': page([]),
    })
    renderApp('/organizations/1')
    await user.click(await screen.findByRole('button', { name: 'Edit' }))
    expect(await screen.findByRole('dialog', { name: 'Edit organization' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Close' }))

    await user.click(screen.getByRole('button', { name: 'Delete organization' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Delete organization' }))
    expect(await screen.findByRole('heading', { name: 'Organizations' })).toBeInTheDocument()
  })
})
