import { join } from 'node:path'
import { test } from './fixtures'

// K17: screenshots of every screen for the side-by-side review with final-pipeline.png and final-dashboard.png.
// They land in test-results/screens/ (ignored by git).
const OUT = join(__dirname, '..', 'test-results', 'screens')
const WIDTHS = [1440, 1280, 1180]

const SCREENS: { name: string; path: string }[] = [
  { name: 'dashboard', path: '/' },
  { name: 'pipeline', path: '/pipeline' },
  { name: 'deals', path: '/deals' },
  { name: 'contacts', path: '/contacts' },
  { name: 'organizations', path: '/organizations' },
  { name: 'deal', path: '/deals/1' },
  { name: 'contact', path: '/contacts/1' },
  { name: 'organization', path: '/organizations/1' },
]

for (const width of WIDTHS) {
  test(`screenshots at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 960 })
    for (const screen of SCREENS) {
      await page.goto(screen.path)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(400)
      await page.screenshot({ path: join(OUT, `${screen.name}-${width}.png`), fullPage: true })
    }
  })
}
