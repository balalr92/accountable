import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

// R-32 and D1: light mode must look exactly as it did before dark mode. This records the painted colours of
// every element that paints something of its own and compares them with a baseline taken before the change.
// It runs in its own Playwright project, before every test that edits data, so the data is the fresh seed.

const SCREENS = [
  { name: 'dashboard', path: '/' },
  { name: 'pipeline', path: '/pipeline' },
  { name: 'deals', path: '/deals' },
  { name: 'contacts', path: '/contacts' },
  { name: 'organizations', path: '/organizations' },
  { name: 'deal', path: '/deals/1' },
  { name: 'contact', path: '/contacts/1' },
  { name: 'organization', path: '/organizations/1' },
]

/** Runs in the page: one line per element that paints something, keyed by its place in the document. */
function paintedColours(): string[] {
  const CLEAR = new Set(['rgba(0, 0, 0, 0)', 'transparent'])
  const SIDES = ['Top', 'Right', 'Bottom', 'Left'] as const
  const lines: string[] = []
  const place = (el: Element): string => {
    const parts: string[] = []
    for (let node: Element | null = el; node && node !== document.documentElement; node = node.parentElement) {
      const index = node.parentElement ? Array.from(node.parentElement.children).indexOf(node) : 0
      parts.unshift(`${node.tagName.toLowerCase()}[${index}]`)
    }
    return parts.join('>')
  }
  const ownText = (el: Element) => Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '')

  for (const el of Array.from(document.querySelectorAll('html, body, body *'))) {
    if (el.closest('[data-theme-toggle]')) continue
    const style = getComputedStyle(el)
    if (style.display === 'none') continue
    const painted: string[] = []
    if (!CLEAR.has(style.backgroundColor)) painted.push(`bg=${style.backgroundColor}`)
    if (style.backgroundImage !== 'none') painted.push(`image=${style.backgroundImage}`)
    if (style.boxShadow !== 'none') painted.push(`shadow=${style.boxShadow}`)
    for (const side of SIDES) {
      if (
        style.getPropertyValue(`border-${side.toLowerCase()}-style`) !== 'none' &&
        parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0
      ) {
        painted.push(`border${side}=${style.getPropertyValue(`border-${side.toLowerCase()}-color`)}`)
      }
    }
    if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) painted.push(`outline=${style.outlineColor}`)
    if (ownText(el)) painted.push(`color=${style.color}`)
    if (el instanceof SVGElement && el.tagName.toLowerCase() !== 'svg') {
      if (style.fill !== 'none') painted.push(`fill=${style.fill}`)
      if (style.stroke !== 'none') painted.push(`stroke=${style.stroke}`)
    }
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
      painted.push(`color=${style.color}`, `placeholder=${getComputedStyle(el, '::placeholder').color}`)
    }
    if (painted.length) lines.push(`${place(el)} ${painted.join(' ')}`)
  }
  return lines
}

async function settle(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(1500) // chart animation
}

async function record(page: Page): Promise<string> {
  return (await page.evaluate(paintedColours)).join('\n') + '\n'
}

for (const screen of SCREENS) {
  test(`light mode is unchanged: ${screen.name}`, async ({ page }) => {
    await page.goto(screen.path)
    await settle(page)
    expect(await record(page)).toMatchSnapshot(`${screen.name}.txt`)
  })
}

test('light mode is unchanged: an open side panel', async ({ page }) => {
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'New contact' }).click()
  await expect(page.getByRole('dialog', { name: 'New contact' })).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Save contact' }).click() // shows the error colours
  await settle(page)
  expect(await record(page)).toMatchSnapshot('side-panel.txt')
})

test('light mode is unchanged: an open delete dialog', async ({ page }) => {
  await page.goto('/contacts/1')
  await page.getByRole('button', { name: 'Delete contact' }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await settle(page)
  expect(await record(page)).toMatchSnapshot('delete-dialog.txt')
})
