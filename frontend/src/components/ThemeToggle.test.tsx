import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { THEME_KEY } from '../lib/theme'
import { renderApp } from '../test/renderApp'
import { mockApi } from '../test/utils'
import { dashboard } from '../test/fixtures'
import { ThemeToggle } from './ThemeToggle'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

const toggle = (label: string) => screen.getByRole('button', { name: label })

describe('ThemeToggle', () => {
  it('starts as the moon with a switch to dark label and title', () => {
    render(<ThemeToggle />)
    const button = toggle('Switch to dark mode')
    expect(button).toHaveAttribute('title', 'Switch to dark mode')
    expect(button.querySelector('svg')).toHaveClass('lucide-moon')
  })

  it('switches to dark, saves it and flips the icon and label, then back', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    await user.click(toggle('Switch to dark mode'))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem(THEME_KEY)).toBe('dark')
    expect(toggle('Switch to light mode').querySelector('svg')).toHaveClass('lucide-sun')

    await user.click(toggle('Switch to light mode'))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
  })

  it.each(['{Enter}', ' '])('works with the key %j', async (key) => {
    const user = userEvent.setup()
    render(<ThemeToggle />)
    toggle('Switch to dark mode').focus()
    await user.keyboard(key)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('starts as the sun when the page is already dark', () => {
    document.documentElement.dataset.theme = 'dark'
    render(<ThemeToggle />)
    expect(toggle('Switch to light mode').querySelector('svg')).toHaveClass('lucide-sun')
  })

  it('is the last control in the top bar, after New deal', async () => {
    mockApi({ 'GET /dashboard': dashboard })
    renderApp('/')
    const bar = await screen.findByRole('navigation', { name: 'Main' })
    const controls = bar.querySelectorAll('button')
    expect(controls[controls.length - 2]).toHaveTextContent('New deal')
    expect(controls[controls.length - 1]).toHaveAccessibleName('Switch to dark mode')
  })
})
