import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, mockApi, page, renderWithProviders } from '../../test/utils'
import { ContactForm } from './ContactForm'

afterEach(() => vi.unstubAllGlobals())

function setup(extra: Record<string, unknown> = {}) {
  const calls = mockApi({
    'GET /contacts/duplicates': [{ id: 12, name: 'Dana Whitfield', email: 'dana@northwind.com' }],
    'POST /contacts': { id: 99 },
    'GET /organizations': page([]),
    ...extra,
  })
  const onClose = vi.fn()
  renderWithProviders(<ContactForm contact={null} onClose={onClose} />)
  return { calls, onClose, user: userEvent.setup() }
}

describe('ContactForm', () => {
  it('shows the duplicate warning with a link, and still saves (R-27)', async () => {
    const { calls, onClose, user } = setup()
    await user.type(screen.getByLabelText('Name'), 'Dana Two')
    await user.type(screen.getByLabelText('Email'), 'dana@northwind.com')
    await user.tab()

    const warning = await screen.findByTestId('duplicate-warning')
    expect(warning).toHaveTextContent('A contact with this email already exists')
    expect(screen.getByRole('link', { name: 'Dana Whitfield' })).toHaveAttribute(
      'href',
      '/contacts/12',
    )
    expect(warning.closest('[role="alert"]')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Save contact' }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(calls.some((c) => c.method === 'POST' && c.path === '/contacts')).toBe(true)
  })

  it('checks when the field loses focus, not on each keystroke', async () => {
    const { calls, user } = setup()
    await user.type(screen.getByLabelText('Email'), 'dana@northwind.com')
    expect(calls.filter((c) => c.path === '/contacts/duplicates')).toHaveLength(0)
    await user.tab()
    await waitFor(() =>
      expect(calls.filter((c) => c.path === '/contacts/duplicates')).toHaveLength(1),
    )
  })

  it('needs an email or a phone', async () => {
    const { calls, user } = setup()
    await user.type(screen.getByLabelText('Name'), 'Dana')
    await user.click(screen.getByRole('button', { name: 'Save contact' }))
    expect(await screen.findByText('Add an email or a phone number')).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'POST')).toBe(false)
  })

  it('shows server 422 errors under their fields', async () => {
    const { user } = setup({
      'POST /contacts': () =>
        jsonResponse(422, {
          detail: [
            {
              loc: ['body', 'email'],
              msg: 'value is not a valid email address',
              type: 'value_error',
            },
          ],
        }),
    })
    await user.type(screen.getByLabelText('Name'), 'Dana')
    await user.type(screen.getByLabelText('Phone'), '+1 415 555 0134')
    await user.click(screen.getByRole('button', { name: 'Save contact' }))
    expect(await screen.findByText('value is not a valid email address')).toBeInTheDocument()
  })
})
