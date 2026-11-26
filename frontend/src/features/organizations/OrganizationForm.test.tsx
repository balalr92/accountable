import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { organization } from '../../test/fixtures'
import { jsonResponse, mockApi, renderWithProviders } from '../../test/utils'
import { OrganizationForm } from './OrganizationForm'

afterEach(() => vi.unstubAllGlobals())

describe('OrganizationForm', () => {
  it('needs a name', async () => {
    const user = userEvent.setup()
    mockApi({})
    renderWithProviders(<OrganizationForm organization={null} onClose={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Save organization' }))
    expect(await screen.findByText('This field is required')).toBeInTheDocument()
  })

  it('creates an organization and closes', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const calls = mockApi({
      'GET /organizations/duplicates': [],
      'POST /organizations': organization,
    })
    renderWithProviders(<OrganizationForm organization={null} onClose={onClose} />)
    await user.type(screen.getByLabelText('Name'), 'Acme')
    await user.type(screen.getByLabelText('Industry'), 'Retail')
    await user.click(screen.getByRole('button', { name: 'Save organization' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      name: 'Acme',
      industry: 'Retail',
    })
  })

  it('updates an existing organization', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const calls = mockApi({
      'GET /organizations/duplicates': [],
      'PATCH /organizations/1': organization,
    })
    renderWithProviders(<OrganizationForm organization={organization} onClose={onClose} />)
    const name = screen.getByLabelText('Name')
    await user.clear(name)
    await user.type(name, 'Northwind Traders')
    await user.click(screen.getByRole('button', { name: 'Save organization' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
      name: 'Northwind Traders',
    })
  })

  it('warns about a duplicate name when the field loses focus', async () => {
    const user = userEvent.setup()
    mockApi({ 'GET /organizations/duplicates': [{ id: 1, name: 'Northwind', email: null }] })
    renderWithProviders(<OrganizationForm organization={null} onClose={vi.fn()} />)
    await user.type(screen.getByLabelText('Name'), 'Northwind')
    await user.tab()
    expect(await screen.findByRole('link', { name: 'Northwind' })).toBeInTheDocument()
  })

  it('shows a server error under its field', async () => {
    const user = userEvent.setup()
    mockApi({
      'GET /organizations/duplicates': [],
      'POST /organizations': () =>
        jsonResponse(422, {
          detail: [{ loc: ['body', 'website'], msg: 'Bad site', type: 'value_error' }],
        }),
    })
    renderWithProviders(<OrganizationForm organization={null} onClose={vi.fn()} />)
    await user.type(screen.getByLabelText('Name'), 'Acme')
    await user.click(screen.getByRole('button', { name: 'Save organization' }))
    expect(await screen.findByText('Bad site')).toBeInTheDocument()
  })
})
