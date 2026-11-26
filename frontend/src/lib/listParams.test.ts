import { describe, expect, it } from 'vitest'
import { nextSort, readListState, writeListState } from './listParams'

const params = (query: string) => new URLSearchParams(query)

describe('readListState', () => {
  it('reads every part from the URL', () => {
    const state = readListState(
      params('q=acme&sort=value&order=desc&page=2&page_size=50&stage=New&stage=Won'),
      ['stage'],
    )
    expect(state).toEqual({
      q: 'acme',
      sort: 'value',
      order: 'desc',
      page: 2,
      pageSize: 50,
      filters: { stage: ['New', 'Won'] },
    })
  })
  it('falls back to defaults for missing or bad values', () => {
    const state = readListState(params('page=zero&page_size=30&order=sideways'))
    expect(state).toMatchObject({ q: '', sort: null, order: 'asc', page: 1, pageSize: 25 })
  })
})

describe('writeListState', () => {
  it('writes sort and order, leaving defaults out', () => {
    expect(writeListState(params(''), { sort: 'name', order: 'asc' }).toString()).toBe('sort=name')
    expect(writeListState(params(''), { sort: 'name', order: 'desc' }).toString()).toBe(
      'sort=name&order=desc',
    )
  })
  it('changing search goes back to page 1', () => {
    expect(writeListState(params('page=3&sort=name'), { q: 'acme' }).toString()).toBe(
      'sort=name&q=acme',
    )
  })
  it('changing rows per page goes back to page 1', () => {
    const next = writeListState(params('page=3'), { pageSize: 50 })
    expect(next.get('page')).toBeNull()
    expect(next.get('page_size')).toBe('50')
  })
  it('changing a filter goes back to page 1 and replaces its values', () => {
    const next = writeListState(params('page=2&status=lead'), {
      filters: { status: ['qualified', 'customer'] },
    })
    expect(next.getAll('status')).toEqual(['qualified', 'customer'])
    expect(next.get('page')).toBeNull()
  })
  it('keeps the page when only the page changes', () => {
    expect(writeListState(params('q=a'), { page: 2 }).toString()).toBe('q=a&page=2')
    expect(writeListState(params('page=2'), { page: 1 }).toString()).toBe('')
  })
})

describe('nextSort', () => {
  it('cycles ascending, descending, then the default', () => {
    const first = nextSort({ sort: null, order: 'asc' }, 'name')
    expect(first).toEqual({ sort: 'name', order: 'asc' })
    const second = nextSort({ sort: 'name', order: 'asc' }, 'name')
    expect(second).toEqual({ sort: 'name', order: 'desc' })
    const third = nextSort({ sort: 'name', order: 'desc' }, 'name')
    expect(third).toEqual({ sort: null, order: 'asc' })
  })
  it('starts over when another column is clicked', () => {
    expect(nextSort({ sort: 'name', order: 'desc' }, 'value')).toEqual({
      sort: 'value',
      order: 'asc',
    })
  })
})
