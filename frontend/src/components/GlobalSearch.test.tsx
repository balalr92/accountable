import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { contact, contactDetail, dashboard, deal, dealDetail, organization } from '../test/fixtures'
import { renderApp } from '../test/renderApp'
import { mockApi, page } from '../test/utils'

afterEach(() => vi.unstubAllGlobals())

const found = {
  'GET /dashboard': dashboard,
  'GET /organizations': page([organization]),
  'GET /contacts': page([contact]),
  'GET /deals': page([deal]),
  'GET /deals/3': dealDetail,
  'GET /contacts/2': contactDetail,
}

async function search(user: ReturnType<typeof userEvent.setup>, text: string) {
  const box = await screen.findByRole('combobox', { name: 'Search everything' })
  await user.type(box, text)
  return box
}

describe('the top bar search', () => {
  it('groups matches from organizations, contacts and deals', async () => {
    const user = userEvent.setup()
    mockApi(found)
    renderApp('/')
    await search(user, 'north')

    expect(await screen.findByRole('option', { name: /^Northwind/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /^Dana Reyes/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /^Fleet tracking/ })).toBeInTheDocument()
    expect(within(screen.getByRole('listbox')).getByText('Organizations')).toBeInTheDocument()
  })

  it('opens the highlighted match on Enter, moving with the arrow keys', async () => {
    const user = userEvent.setup()
    mockApi(found)
    renderApp('/')
    await search(user, 'north')
    await screen.findByRole('option', { name: /^Fleet tracking/ })

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{ArrowDown}{Enter}')
    expect(await screen.findByRole('heading', { name: 'Fleet tracking' })).toBeInTheDocument()
  })

  it('opens a match when it is clicked', async () => {
    const user = userEvent.setup()
    mockApi(found)
    renderApp('/')
    await search(user, 'dana')
    await user.click(await screen.findByRole('option', { name: /^Dana Reyes/ }))
    expect(await screen.findByRole('heading', { name: 'Dana Reyes' })).toBeInTheDocument()
  })

  it('says when nothing matches, and closes on Escape', async () => {
    const user = userEvent.setup()
    mockApi({
      ...found,
      'GET /organizations': page([]),
      'GET /contacts': page([]),
      'GET /deals': page([]),
    })
    renderApp('/')
    await search(user, 'zzz')
    expect(await screen.findByText(/No matches for "zzz"/)).toBeInTheDocument()

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })

  it('closes when focus leaves it', async () => {
    const user = userEvent.setup()
    mockApi(found)
    renderApp('/')
    await search(user, 'north')
    await screen.findByRole('listbox')
    await user.click(
      screen.getByRole('heading', { name: 'Pipeline funnel' }).closest('section') ?? document.body,
    )
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })
})
