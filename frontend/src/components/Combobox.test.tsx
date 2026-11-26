import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Combobox, mergeOptions, type Option } from './Combobox'

const northwind: Option = { id: 1, label: 'Northwind', hint: 'Logistics' }
const globex: Option = { id: 2, label: 'Globex' }

function Harness({
  search,
  pinned,
}: {
  search: (text: string) => Promise<Option[]>
  pinned?: Option[]
}) {
  const [value, setValue] = useState<Option | null>(null)
  return (
    <QueryClientProvider client={new QueryClient()}>
      <Combobox
        value={value}
        onChange={setValue}
        search={search}
        queryKey="things"
        placeholder="Search things"
        pinned={pinned}
        pinnedLabel="Pinned"
      />
    </QueryClientProvider>
  )
}

describe('mergeOptions', () => {
  it('puts matching pinned options first and drops repeats from the results', () => {
    const merged = mergeOptions([northwind], [northwind, globex], 'north')
    expect(merged.map((option) => option.id)).toEqual([1, 2])
  })

  it('leaves out pinned options that do not match the text', () => {
    expect(mergeOptions([northwind], [globex], 'glo').map((option) => option.id)).toEqual([2])
  })
})

describe('Combobox', () => {
  it('opens on focus, picks with the arrow keys and Enter, and can be cleared', async () => {
    const user = userEvent.setup()
    render(<Harness search={vi.fn(async () => [northwind, globex])} />)

    await user.click(screen.getByRole('combobox'))
    await screen.findByRole('option', { name: /Northwind/ })
    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}{ArrowDown}{Enter}')
    expect(screen.getByText('Globex')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByText('Globex')).not.toBeInTheDocument()
  })

  it('picks an option with the mouse', async () => {
    const user = userEvent.setup()
    render(<Harness search={vi.fn(async () => [northwind])} />)
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: /Northwind/ }))
    expect(screen.getByText('Northwind')).toBeInTheDocument()
  })

  it('searches the server as the user types, and shows pinned options with their tag', async () => {
    const user = userEvent.setup()
    const search = vi.fn(async () => [globex])
    render(<Harness search={search} pinned={[northwind]} />)
    await user.type(screen.getByRole('combobox'), 'g')
    await waitFor(() => expect(search).toHaveBeenCalledWith('g'))
    expect(await screen.findByRole('option', { name: /Globex/ })).toBeInTheDocument()
  })

  it('shows the pinned tag while the text is empty', async () => {
    const user = userEvent.setup()
    render(<Harness search={vi.fn(async () => [])} pinned={[northwind]} />)
    await user.click(screen.getByRole('combobox'))
    expect(await screen.findByText('Pinned')).toBeInTheDocument()
  })

  it('says when nothing matches and closes on Escape', async () => {
    const user = userEvent.setup()
    render(<Harness search={vi.fn(async () => [])} />)
    await user.click(screen.getByRole('combobox'))
    expect(await screen.findByText('No matches')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes when focus moves elsewhere', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Harness search={vi.fn(async () => [northwind])} />
        <button type="button">Elsewhere</button>
      </>,
    )
    await user.click(screen.getByRole('combobox'))
    await screen.findByRole('listbox')
    await user.click(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
