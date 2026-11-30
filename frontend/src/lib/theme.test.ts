import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyTheme, currentTheme, readTheme, saveTheme, THEME_KEY } from './theme'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('readTheme', () => {
  it('reads light from empty storage', () => {
    expect(readTheme()).toBe('light')
  })

  it('reads dark when dark is stored', () => {
    localStorage.setItem(THEME_KEY, 'dark')
    expect(readTheme()).toBe('dark')
  })

  it.each(['light', 'Dark', '', 'junk'])('reads light for %j', (value) => {
    localStorage.setItem(THEME_KEY, value)
    expect(readTheme()).toBe('light')
  })

  it('reads light when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readTheme()).toBe('light')
  })
})

describe('saveTheme', () => {
  it('writes the key', () => {
    saveTheme('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('does not throw when storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveTheme('dark')).not.toThrow()
  })
})

describe('applyTheme', () => {
  it('sets data-theme on the html element', () => {
    applyTheme('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(currentTheme()).toBe('dark')
  })

  it('reads light when the attribute is missing', () => {
    expect(currentTheme()).toBe('light')
  })
})

describe('the inline script in index.html', () => {
  const html = readFileSync(join(__dirname, '..', '..', 'index.html'), 'utf-8')

  it('uses the same storage key and values as theme.ts', () => {
    expect(html).toContain(`localStorage.getItem('${THEME_KEY}') === 'dark'`)
    expect(html).toContain(`setAttribute('data-theme', 'dark')`)
    expect(html).toContain(`setAttribute('data-theme', 'light')`)
  })

  it('comes before the bundle', () => {
    expect(html.indexOf('data-theme')).toBeLessThan(html.indexOf('/src/main.tsx'))
  })
})
