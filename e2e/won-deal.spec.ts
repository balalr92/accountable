import { makeDeal } from './api'
import { expect, figure, test } from './fixtures'

test('marking a deal won raises this month\'s revenue and deals won (flow 7)', async ({ page, request }) => {
  const value = 12_345
  const deal = await makeDeal(request, { stage: 'Negotiation', value })

  await page.goto('/')
  const revenue = page.getByTestId('revenue-this-month')
  const won = page.getByTestId('kpi-deals-won')
  await expect(revenue).toHaveAttribute('data-value', /\d+/)
  const before = { revenue: await figure(revenue), won: await figure(won) }

  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit' }).click()
  const panel = page.getByRole('dialog', { name: 'Edit deal' })
  await panel.getByLabel('Stage').selectOption('Won')
  await panel.getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByText('Deal saved')).toBeVisible()

  await page.goto('/')
  await expect.poll(() => figure(revenue)).toBe(before.revenue + value)
  await expect.poll(() => figure(won)).toBe(before.won + 1)
  await expect(page.getByTestId('recent-item').first()).toContainText('Moved from Negotiation to Won')
})
