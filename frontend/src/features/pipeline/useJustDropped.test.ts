import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useJustDropped } from './useJustDropped'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useJustDropped', () => {
  it('reads a click right after a drop as part of the drop, but not a click soon after', () => {
    const { result } = renderHook(() => useJustDropped())
    expect(result.current.justDropped()).toBe(false)

    result.current.markDrop()
    vi.advanceTimersByTime(10)
    expect(result.current.justDropped()).toBe(true)

    vi.advanceTimersByTime(100)
    expect(result.current.justDropped()).toBe(false)
  })
})
