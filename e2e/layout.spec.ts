import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!

test('content is up to 1440px with 32px padding, and the top bar is the same everywhere, with no sidebar (flow 10)', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  const bars: { x: number; y: number; width: number; height: number }[] = []
  for (const path of ['/', '/pipeline', '/deals', '/contacts', '/organizations']) {
    await page.goto(path)
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    bars.push((await page.getByRole('navigation', { name: 'Main' }).boundingBox())!)
    const wrap = await page.locator('main').evaluate((main) => {
      const style = getComputedStyle(main.parentElement!)
      return { max: style.maxWidth, left: style.paddingLeft, right: style.paddingRight, width: main.parentElement!.getBoundingClientRect().width }
    })
    expect(wrap).toMatchObject({ max: '1440px', left: '32px', right: '32px' })
    expect(wrap.width).toBeLessThanOrEqual(1440)
    await expect(page.getByRole('complementary')).toHaveCount(0)
  }
  for (const bar of bars) expect(bar).toEqual(bars[0])
  expect(bars[0].y).toBe(16) // the panel sits 16px from the top of the window
})

test('below 1180px the tab labels hide and show as tooltips; at 1180px they show (flow 10)', async ({ page }) => {
  const tab = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Deals' })
  const label = tab.locator('span')

  await page.setViewportSize({ width: 1179, height: 800 })
  await page.goto('/')
  await expect(label).toBeHidden()
  await expect(tab).toHaveAttribute('title', 'Deals')
  await tab.hover()
  expect(await tab.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('"Deals"')
  await page.mouse.move(0, 400)
  await tab.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  expect(await tab.evaluate((el) => getComputedStyle(el, '::after').content)).toBe('"Deals"')

  await page.setViewportSize({ width: 1180, height: 800 })
  await expect(label).toBeVisible()
})

test('pipeline columns are at least 240px, Won and Lost 210px, and the page does not scroll sideways (flow 10)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/pipeline')
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation']) {
    const column = (await page.getByRole('region', { name: `${stage} column` }).boundingBox())!
    expect(column.width).toBeGreaterThanOrEqual(240)
  }
  for (const stage of ['Won', 'Lost']) {
    const column = (await page.getByRole('region', { name: `${stage} column` }).boundingBox())!
    expect(Math.round(column.width)).toBe(210)
  }
  for (const width of [1440, 1280, 1180]) {
    await page.setViewportSize({ width, height: 900 })
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow, `page scrolls sideways at ${width}px`).toBeLessThanOrEqual(0)
  }
  // a column keeps its header and scrolls on its own
  await page.setViewportSize({ width: 1440, height: 700 })
  const list = page.getByRole('region', { name: 'New column' }).locator('[class*="list"]')
  expect(await list.evaluate((el) => getComputedStyle(el).overflowY)).toBe('auto')
})

test('buttons are 36px high (flow 10)', async ({ page }) => {
  await page.goto('/organizations')
  for (const name of ['New deal', 'New organization']) {
    const button = page.getByRole('button', { name }).first()
    expect((await button.boundingBox())!.height).toBe(36)
  }
  await page.getByRole('button', { name: 'New organization' }).click()
  const save = page.getByRole('button', { name: 'Save organization' })
  expect((await save.boundingBox())!.height).toBe(36)
  expect((await page.getByRole('button', { name: 'Cancel' }).boundingBox())!.height).toBe(36)
})

// The focused control, or the box that holds it, shows a 2px ring.
async function ringWidth(page: Page): Promise<string> {
  return page.evaluate(() => {
    let element: Element | null = document.activeElement
    for (let depth = 0; element && depth < 3; depth += 1, element = element.parentElement) {
      const style = getComputedStyle(element)
      if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) return style.outlineWidth
    }
    return '0px'
  })
}

test('every control shows a visible 2px focus ring when tabbed to (flow 10)', async ({ page }) => {
  await page.goto('/organizations')
  for (let step = 0; step < 14; step += 1) {
    await page.keyboard.press('Tab')
    expect(await ringWidth(page), `tab stop ${step + 1}`).toBe('2px')
  }

  await page.getByRole('button', { name: 'New organization' }).click()
  const panel = page.getByRole('dialog', { name: 'New organization' })
  await expect(panel.getByLabel('Name')).toBeFocused()
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press('Tab')
    expect(await ringWidth(page), `form tab stop ${step + 1}`).toBe('2px')
  }
  await page.keyboard.press('Escape')

  await page.goto('/pipeline')
  await page.getByRole('combobox', { name: 'Search everything' }).focus()
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press('Tab')
    expect(await ringWidth(page), `board tab stop ${step + 1}`).toBe('2px')
  }
})

test('the sizes the spec gives for the page chrome', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  expect((await box(page, 'nav[aria-label="Main"]')).width).toBe(1376)
})
