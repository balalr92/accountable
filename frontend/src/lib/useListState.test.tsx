import { act, render } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { useListState, type ListPatch } from './listParams'

function setup() {
  const updates: ((patch: ListPatch) => void)[] = []
  const search = { current: '' }
  function Probe() {
    const { update } = useListState()
    updates.push(update)
    search.current = useLocation().search
    return null
  }
  render(
    <MemoryRouter>
      <Probe />
    </MemoryRouter>,
  )
  return { first: () => updates[0], search }
}

describe('useListState update', () => {
  it('keeps an earlier change when a later one comes from an update function that is out of date', () => {
    const { first, search } = setup()
    const staleUpdate = first()

    act(() => staleUpdate({ sort: 'value', order: 'asc' }))
    act(() => staleUpdate({ q: 'dana' }))

    const params = new URLSearchParams(search.current)
    expect(params.get('sort')).toBe('value')
    expect(params.get('q')).toBe('dana')
  })
})
