import { createColumnHelper } from '@tanstack/react-table'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { nextSort } from '../lib/listParams'
import { DataTable, type AppFeatures } from './DataTable'

interface Row {
  id: number
  name: string
}
const helper = createColumnHelper<AppFeatures, Row>()
const columns = helper.columns([helper.accessor('name', { id: 'name', header: 'Name' })])

function Harness({
  rows,
  loading = false,
  search = '',
  onClear = () => {},
}: {
  rows: Row[] | undefined
  loading?: boolean
  search?: string
  onClear?: () => void
}) {
  const [sort, setSort] = useState<{ sort: string | null; order: 'asc' | 'desc' }>({
    sort: null,
    order: 'asc',
  })
  return (
    <DataTable
      columns={columns}
      rows={rows}
      loading={loading}
      pageSize={25}
      noun="deal"
      nounPlural="deals"
      search={search}
      sort={sort.sort}
      order={sort.order}
      sortable={['name']}
      onSort={(column) => setSort((s) => ({ ...s, ...nextSort(s, column) }) as typeof s)}
      onClearSearch={onClear}
      onOpen={vi.fn()}
      onEdit={vi.fn()}
      onDelete={vi.fn()}
    />
  )
}

describe('DataTable', () => {
  it('holds the space with grey rows while loading, one for each row on the page', () => {
    render(<Harness rows={undefined} loading />)
    expect(screen.getAllByTestId('skeleton-row')).toHaveLength(25)
  })

  it('names the search in the empty state and clears it', async () => {
    const onClear = vi.fn()
    render(<Harness rows={[]} search="acme" onClear={onClear} />)
    expect(screen.getByText('No deals match "acme".')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(onClear).toHaveBeenCalledOnce()
  })

  it('cycles the sort heading ascending, descending, then default, with an arrow', async () => {
    const user = userEvent.setup()
    render(<Harness rows={[{ id: 1, name: 'Fleet tracking' }]} />)
    const heading = screen.getByRole('columnheader', { name: /name/i })
    expect(heading).not.toHaveAttribute('aria-sort')
    await user.click(screen.getByRole('button', { name: /name/i }))
    expect(heading).toHaveAttribute('aria-sort', 'ascending')
    await user.click(screen.getByRole('button', { name: /name/i }))
    expect(heading).toHaveAttribute('aria-sort', 'descending')
    await user.click(screen.getByRole('button', { name: /name/i }))
    expect(heading).not.toHaveAttribute('aria-sort')
  })

  it('shows the rows', () => {
    render(<Harness rows={[{ id: 1, name: 'Fleet tracking' }]} />)
    expect(screen.getByText('Fleet tracking')).toBeInTheDocument()
  })
})
