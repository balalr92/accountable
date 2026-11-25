import { expect, figure, test } from './fixtures'

test('the app opens on the dashboard with data everywhere (flow 1)', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByText(/Good (morning|afternoon|evening)\./)).toBeVisible()
  await expect(page.getByText(new Date().getFullYear().toString()).first()).toBeVisible()

  await expect(page.getByTestId('revenue-chart').locator('svg').first()).toBeVisible()
  for (const tile of ['open-pipeline', 'expected-revenue', 'deals-won']) {
    expect(await figure(page.getByTestId(`kpi-${tile}`))).toBeGreaterThan(0)
  }
  await expect(page.getByTestId('kpi-win-rate')).not.toHaveText('0%')

  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won']) {
    await expect(page.getByTestId(`funnel-${stage}`)).toBeVisible()
  }
  await expect(page.getByTestId('won-lost-chart').locator('.recharts-bar-rectangle').first()).toBeVisible()

  await expect(page.getByRole('tab', { name: /Overdue/ })).toContainText('5')
  await expect(page.getByRole('tab', { name: /Today/ })).toContainText('2')
  await expect(page.getByRole('tab', { name: /Upcoming/ })).toContainText('6')
  await expect(page.getByTestId('follow-up')).toHaveCount(5)
  await expect(page.getByTestId('recent-item')).toHaveCount(9)
})

test('hovering a funnel piece and the revenue chart shows their figures (4.9)', async ({ page }) => {
  await page.goto('/')
  await page.getByTestId('funnel-Proposal').hover()
  await expect(page.getByTestId('funnel-tip')).toContainText(/Proposal.*\$[\d,]+.*\d+ deals?/s)

  const chart = page.getByTestId('revenue-chart')
  const box = (await chart.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5)
  await expect(page.getByTestId('revenue-tip')).toContainText(/20\d\d.*\$[\d,]+.*won/s)
})
