import { expect, test as base, type Locator, type Page } from '@playwright/test'
import { TEST_MOMENT } from './testDay'

interface Fixtures {
  /** Patterns of console errors a test expects (for example a request it forces to fail). */
  allowedErrors: RegExp[]
  guard: void
  dayClock: void
}

/**
 * Every test fails on a console error or page error, and on any request that leaves localhost (K1).
 */
export const test = base.extend<Fixtures>({
  allowedErrors: async ({}, use) => use([]),
  // Starts the browser clock on the test day and lets it tick (a frozen clock never ends useJustDropped's window). The seed is pinned to the same day (playwright.config.ts), so follow-ups stay overdue, due today or upcoming.
  dayClock: [
    async ({ page }, use) => {
      await page.clock.install({ time: TEST_MOMENT })
      await use()
    },
    { auto: true },
  ],
  guard: [
    async ({ page, allowedErrors }, use) => {
      const errors: string[] = []
      const external: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error' && !allowedErrors.some((pattern) => pattern.test(message.text()))) {
          errors.push(message.text())
        }
      })
      page.on('pageerror', (error) => errors.push(String(error)))
      page.on('request', (request) => {
        const { protocol, hostname } = new URL(request.url())
        if (protocol.startsWith('http') && hostname !== 'localhost' && hostname !== '127.0.0.1') external.push(request.url())
      })
      await use()
      expect(errors, 'console errors').toEqual([])
      expect(external, 'requests that left localhost').toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export const unique = (label: string) => `E2E ${label} ${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`

export async function openSection(page: Page, name: 'Dashboard' | 'Pipeline' | 'Deals' | 'Contacts' | 'Organizations') {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
}

/** Starts the page in a saved mode, the way a returning visitor would have it (R-31). */
export async function useTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((value) => localStorage.setItem('accountable-theme', value), theme)
}

/** A number shown as text such as "$48,000" or "$1.2M", read back from its data-value when it has one. */
export async function figure(locator: Locator): Promise<number> {
  const raw = await locator.getAttribute('data-value')
  if (raw !== null) return Number(raw)
  return Number((await locator.innerText()).replace(/[^0-9.]/g, ''))
}

/**
 * Drag a card to a point in a target element with the mouse, in small steps.
 * A drop near the bottom of the window makes the board autoscroll and a Cancel leaves the page scrolled,
 * so the card is scrolled into view first or the mouse would go down outside the window.
 */
export async function dragTo(page: Page, card: Locator, target: Locator, position: { x: number; y: number } = { x: 0.5, y: 0.5 }) {
  await card.scrollIntoViewIfNeeded()
  const from = (await card.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + from.height / 2 + 12, { steps: 4 })
  await page.mouse.move(to.x + to.width * position.x, to.y + to.height * position.y, { steps: 15 })
  await page.mouse.up()
}
