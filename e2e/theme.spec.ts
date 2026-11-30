import type { Locator, Page } from '@playwright/test'
import { expect, test, unique, useTheme } from './fixtures'

// Flow 9 and the dark-mode checks (spec 4.12: R-30, R-31, R-32).

const PAGE_LIGHT = 'rgb(240, 244, 245)'
const PAGE_DARK = 'rgb(4, 35, 46)'
const BLACK = 'rgb(0, 0, 0)'
const MIDNIGHT = 'rgb(7, 59, 76)'
const SEA_MIST = 'rgb(205, 216, 219)'
const ROUTES = ['/', '/pipeline', '/deals', '/contacts', '/organizations', '/deals/1', '/contacts/1', '/organizations/1']

const css = (locator: Locator, property: string) =>
  locator.first().evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property)
const theme = (page: Page) => page.locator('html').getAttribute('data-theme')
const toggle = (page: Page, mode: 'dark' | 'light') => page.getByRole('button', { name: `Switch to ${mode} mode` })
const saved = (page: Page) => page.evaluate(() => localStorage.getItem('accountable-theme'))
const revenuePanel = (page: Page) => page.getByTestId('revenue-chart').locator('xpath=ancestor::section[1]')

test('opens in light mode (flow 9, R-31)', async ({ page }) => {
  await page.goto('/')
  expect(await theme(page)).toBe('light')
  expect(await css(page.locator('body'), 'background-color')).toBe(PAGE_LIGHT)
  await expect(toggle(page, 'dark')).toBeVisible()
})

test('every page has the toggle, last in the top bar (R-30)', async ({ page }) => {
  for (const path of ROUTES) {
    await page.goto(path)
    const bar = page.getByRole('navigation', { name: 'Main' })
    await expect(toggle(page, 'dark')).toBeVisible()
    await expect(toggle(page, 'dark')).toHaveAttribute('title', 'Switch to dark mode')
    await expect(bar.locator('button').last()).toHaveAccessibleName('Switch to dark mode')
    expect((await toggle(page, 'dark').boundingBox())!.height).toBe(36)
  }
})

test('switches, and is remembered after a reload (flow 9)', async ({ page }) => {
  await page.goto('/')
  await toggle(page, 'dark').click()
  expect(await css(page.locator('body'), 'background-color')).toBe(PAGE_DARK)
  expect(await css(page.getByRole('navigation', { name: 'Main' }), 'background-color')).toBe(BLACK)
  await expect(toggle(page, 'light')).toBeVisible()
  expect(await saved(page)).toBe('dark')

  await page.reload()
  expect(await theme(page)).toBe('dark')
  expect(await saved(page)).toBe('dark')
  await expect(toggle(page, 'light')).toBeVisible()

  await toggle(page, 'light').click()
  await page.reload()
  expect(await theme(page)).toBe('light')
  expect(await css(page.locator('body'), 'background-color')).toBe(PAGE_LIGHT)
})

test('a saved dark page is dark before the bundle loads, so it never flashes (R-31)', async ({ page }) => {
  await useTheme(page, 'dark')
  await page.route('**/src/main.tsx*', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto('/')
  expect(await theme(page)).toBe('dark')
  expect(await css(page.locator('body'), 'background-color')).toBe(PAGE_DARK)
})

test('a junk saved value opens in light mode', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('accountable-theme', 'Dark!'))
  await page.goto('/')
  expect(await theme(page)).toBe('light')
  expect(await css(page.locator('body'), 'background-color')).toBe(PAGE_LIGHT)
})

test('dialogs, the search popover, charts and the board follow dark mode', async ({ page }) => {
  await useTheme(page, 'dark')

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(await css(page.locator('html'), 'color-scheme')).toBe('dark')
  const chart = page.getByTestId('won-lost-chart')
  expect(
    await chart
      .locator('.recharts-cartesian-grid line')
      .first()
      .evaluate((el) => getComputedStyle(el).stroke),
  ).toBe('rgb(22, 52, 62)')
  const lost = chart.locator('.recharts-bar').nth(1).locator('path').first()
  expect(await lost.evaluate((el) => getComputedStyle(el).fill)).toBe('rgb(74, 102, 112)')
  expect(await css(revenuePanel(page), 'background-color')).toBe(MIDNIGHT)

  await page.getByRole('combobox', { name: 'Search everything' }).fill('a')
  const popover = page.getByRole('listbox', { name: 'Search results' })
  await expect(popover).toBeVisible()
  expect(await css(popover, 'background-color')).toBe(BLACK)

  await page.goto('/contacts')
  await page.getByRole('button', { name: 'New contact' }).click()
  expect(await css(page.getByRole('dialog', { name: 'New contact' }), 'background-color')).toBe(BLACK)
  expect(await css(page.locator('[class*="dim"]'), 'background-color')).toBe('rgba(0, 0, 0, 0.6)')
  await page.keyboard.press('Escape')

  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Delete contact' }).click()
  expect(await css(page.getByRole('alertdialog'), 'background-color')).toBe(BLACK)
  expect(await css(page.locator('[class*="backdrop"]'), 'background-color')).toBe('rgba(0, 0, 0, 0.7)')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()

  await page.goto('/pipeline')
  const dot = page.getByRole('region', { name: 'Negotiation column' }).locator('span[style*="stage-negotiation"]').first()
  expect(await dot.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(127, 179, 196)')
})

test('the revenue panel is Midnight in both modes', async ({ page }) => {
  await page.goto('/')
  expect(await css(revenuePanel(page), 'background-color')).toBe(MIDNIGHT)
  await toggle(page, 'dark').click()
  expect(await css(revenuePanel(page), 'background-color')).toBe(MIDNIGHT)
})

test('a toast follows the mode while it is open (R-30)', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'New contact' }).click()
  const panel = page.getByRole('dialog', { name: 'New contact' })
  await panel.getByLabel('Name').fill(unique('Toast'))
  await panel.getByLabel('Phone').fill('+1 415 555 0101')
  await panel.getByRole('button', { name: 'Save contact' }).click()

  const toast = page.locator('[data-sonner-toast]', {
    hasText: 'Contact saved',
  })
  await expect(toast).toBeVisible()
  expect(await css(toast, 'background-color')).toBe('rgb(255, 255, 255)')
  await toggle(page, 'dark').click()
  await expect.poll(() => css(toast, 'background-color')).toBe(BLACK)
  expect(await css(toast, 'color')).toBe(SEA_MIST)
})
