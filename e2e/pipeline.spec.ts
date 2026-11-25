import type { Page } from '@playwright/test'
import { dayFromToday, getJson, makeDeal, makeOrganization, patchDeal } from './api'
import { dragTo, expect, test, unique } from './fixtures'

const column = (page: Page, stage: string) => page.getByRole('region', { name: `${stage} column` })
const count = async (page: Page, stage: string) => Number(await page.getByTestId(`count-${stage}`).innerText())
const total = async (page: Page, stage: string) => Number(await page.getByTestId(`total-${stage}`).getAttribute('data-value'))
const stat = async (page: Page, label: string) =>
  Number((await page.getByTestId(`stat-${label}`).innerText()).replace(/[^0-9]/g, ''))
const card = (page: Page, id: number) => page.getByTestId(`card-${id}`)
const names = (page: Page, stage: string) => column(page, stage).locator('[data-testid^="card-"]').allInnerTexts()

test('drag a card to another column: stage, probability, totals, timeline and Deals table (flow 4)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Board org')
  const deal = await makeDeal(request, { organization_id: org.id, stage: 'Proposal', value: 40_000 })
  await page.goto('/pipeline')
  await expect(card(page, deal.id)).toBeVisible()

  const before = {
    proposal: { count: await count(page, 'Proposal'), total: await total(page, 'Proposal') },
    negotiation: { count: await count(page, 'Negotiation'), total: await total(page, 'Negotiation') },
    open: await stat(page, 'open-pipeline'),
    expected: await stat(page, 'expected-revenue'),
  }

  await dragTo(page, card(page, deal.id), column(page, 'Negotiation'), { x: 0.5, y: 0.95 })

  // counts, column totals and board stats change at once (R-25)
  await expect(page.getByTestId('count-Proposal')).toHaveText(String(before.proposal.count - 1))
  await expect(page.getByTestId('count-Negotiation')).toHaveText(String(before.negotiation.count + 1))
  expect(await total(page, 'Proposal')).toBe(before.proposal.total - 40_000)
  expect(await total(page, 'Negotiation')).toBe(before.negotiation.total + 40_000)
  expect(await stat(page, 'open-pipeline')).toBe(before.open)
  await expect.poll(() => stat(page, 'expected-revenue')).toBe(before.expected + 40_000 * 0.2)
  await expect(column(page, 'Negotiation').getByTestId(`card-${deal.id}`)).toBeVisible()

  // the deal itself: stage, probability and a timeline entry
  await card(page, deal.id).click()
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`))
  await expect(page.getByText('Negotiation').first()).toBeVisible()
  await expect(page.getByText('60%')).toBeVisible()
  await expect(page.getByTestId('timeline-item').first()).toContainText('Moved from Proposal to Negotiation')

  // the Deals table agrees
  await page.goto(`/deals?q=${encodeURIComponent(deal.name)}`)
  const row = page.getByRole('row', { name: new RegExp(deal.name) })
  await expect(row).toContainText('Negotiation')
  await expect(row).toContainText('60%')
})

test('reorder inside a column: kept after a reload, and no timeline entry (flow 4)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Order org')
  const first = await makeDeal(request, { organization_id: org.id, stage: 'Proposal' })
  const second = await makeDeal(request, { organization_id: org.id, stage: 'Proposal' })
  const third = await makeDeal(request, { organization_id: org.id, stage: 'Proposal' })
  await page.goto('/pipeline')
  const ours = [third, second, first].map((d) => d.name) // newest deals are on top
  const mine = async () => (await names(page, 'Proposal')).filter((text) => ours.some((n) => text.includes(n))).map((text) => ours.find((n) => text.includes(n)))
  await expect.poll(mine).toEqual(ours)

  await dragTo(page, card(page, third.id), card(page, first.id), { x: 0.5, y: 0.8 })
  await expect.poll(mine).toEqual([second.name, first.name, third.name])

  await page.reload()
  await expect.poll(mine).toEqual([second.name, first.name, third.name])
  const detail = await getJson(request, `/deals/${third.id}`)
  expect(detail.stage).toBe('Proposal')
  expect(detail.timeline).toHaveLength(0)
})

test('move a card with the keyboard (flow 4)', async ({ page, request }) => {
  const deal = await makeDeal(request, { stage: 'Proposal' })
  await page.goto('/pipeline')
  const target = card(page, deal.id)
  await expect(target).toBeVisible()
  await target.focus()
  const announced = page.locator('[aria-live]').filter({ hasText: /\S/ })
  await page.keyboard.press('Space')
  await expect(announced).toContainText('is over Proposal') // picked up
  await page.keyboard.press('ArrowRight')
  await expect(announced).toContainText('is over Negotiation')
  await page.keyboard.press('Space')
  await expect(announced).toContainText('Moved')
  await expect(column(page, 'Negotiation').getByTestId(`card-${deal.id}`)).toBeVisible()
  await expect.poll(async () => (await getJson(request, `/deals/${deal.id}`)).stage).toBe('Negotiation')
})

test('a Won card dragged into New asks for a close date; Cancel puts it back, Reopen saves (flow 4)', async ({ page, request }) => {
  const deal = await makeDeal(request, { stage: 'Won', value: 25_000, close_date: dayFromToday(0) })
  await page.goto('/pipeline')
  await expect(card(page, deal.id)).toBeVisible()
  const wonBefore = await count(page, 'Won')
  const newBefore = await count(page, 'New')
  const openBefore = await stat(page, 'open-pipeline')

  await dragTo(page, card(page, deal.id), column(page, 'New'), { x: 0.5, y: 0.95 })
  const prompt = page.getByRole('alertdialog')
  await expect(prompt).toContainText('Reopen')
  await expect(prompt.getByLabel('New close date')).toHaveValue(dayFromToday(30))
  // nothing is saved and the totals do not change until Reopen
  expect(await count(page, 'Won')).toBe(wonBefore)
  expect(await stat(page, 'open-pipeline')).toBe(openBefore)

  await prompt.getByRole('button', { name: 'Cancel' }).click()
  await expect(column(page, 'Won').getByTestId(`card-${deal.id}`)).toBeVisible()
  expect(await count(page, 'Won')).toBe(wonBefore)
  expect(await count(page, 'New')).toBe(newBefore)
  expect((await getJson(request, `/deals/${deal.id}`)).stage).toBe('Won')

  await dragTo(page, card(page, deal.id), column(page, 'New'), { x: 0.5, y: 0.95 })
  await page.getByRole('alertdialog').getByRole('button', { name: 'Reopen' }).click()
  await expect(column(page, 'New').getByTestId(`card-${deal.id}`)).toBeVisible()
  await expect(page.getByTestId('count-New')).toHaveText(String(newBefore + 1))
  await expect.poll(async () => (await getJson(request, `/deals/${deal.id}`)).stage).toBe('New')
  expect((await getJson(request, `/deals/${deal.id}`)).close_date).toBe(dayFromToday(30))
})

test('a failed move puts the card back and says so (flow 4)', async ({ page, request, allowedErrors }) => {
  allowedErrors.push(/500/)
  const deal = await makeDeal(request, { stage: 'Proposal' })
  await page.goto('/pipeline')
  await expect(card(page, deal.id)).toBeVisible()
  const before = { proposal: await count(page, 'Proposal'), negotiation: await count(page, 'Negotiation') }
  await page.route('**/api/deals/*/move*', (route) => route.fulfill({ status: 500, json: { detail: 'nope' } }))

  await dragTo(page, card(page, deal.id), column(page, 'Negotiation'), { x: 0.5, y: 0.95 })
  await expect(page.getByText("Couldn't move the deal. Try again.")).toBeVisible()
  await expect(column(page, 'Proposal').getByTestId(`card-${deal.id}`)).toBeVisible()
  expect(await count(page, 'Proposal')).toBe(before.proposal)
  expect(await count(page, 'Negotiation')).toBe(before.negotiation)
})

test('a late card shows the Late tag on the board and in the Deals table (flow 4)', async ({ page, request }) => {
  const deal = await makeDeal(request, { stage: 'Qualified', close_date: dayFromToday(-3) })
  await page.goto('/pipeline')
  await expect(card(page, deal.id)).toContainText('Late')
  await page.goto(`/deals?q=${encodeURIComponent(deal.name)}`)
  await expect(page.getByRole('row', { name: new RegExp(deal.name) })).toContainText('Late')
})

test('add a deal from a column: starts at that stage and lands on top (flow 5)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Column org')
  const name = unique('Column deal')
  await page.goto('/pipeline')
  const before = { count: await count(page, 'Qualified'), total: await total(page, 'Qualified') }

  await column(page, 'Qualified').getByRole('button', { name: 'Add deal' }).click()
  const panel = page.getByRole('dialog', { name: 'New deal' })
  await expect(panel.getByLabel('Stage')).toHaveValue('Qualified')
  await expect(panel.getByLabel('Probability (%)')).toHaveValue('20')
  await panel.getByLabel('Name').fill(name)
  await panel.getByLabel('Organization').fill(org.name)
  await panel.getByRole('option', { name: new RegExp(org.name) }).click()
  await panel.getByLabel('Value').fill('30000')
  await panel.getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByText('Deal saved')).toBeVisible()

  await expect(page.getByTestId('count-Qualified')).toHaveText(String(before.count + 1))
  expect(await total(page, 'Qualified')).toBe(before.total + 30_000)
  await expect(column(page, 'Qualified').locator('[data-testid^="card-"]').first()).toContainText(name)
})

test('dropping on Won goes to the top and keeps the deal there (K3)', async ({ page, request }) => {
  const deal = await makeDeal(request, { stage: 'Negotiation', value: 10_000 })
  await page.goto('/pipeline')
  await expect(card(page, deal.id)).toBeVisible()
  const wonBefore = await count(page, 'Won')
  await dragTo(page, card(page, deal.id), column(page, 'Won'), { x: 0.5, y: 0.6 })
  await expect(page.getByTestId('count-Won')).toHaveText(String(wonBefore + 1))
  await expect(column(page, 'Won').locator('[data-testid^="card-"]').first()).toContainText(deal.name)
  await page.reload()
  await expect(column(page, 'Won').locator('[data-testid^="card-"]').first()).toContainText(deal.name)
  const moved = await getJson(request, `/deals/${deal.id}`)
  expect(moved.close_date <= dayFromToday(0)).toBe(true)
  await patchDeal(request, deal.id, { name: deal.name }) // still saves with the new stage
})

test('holding the pointer in the gap between two columns does not crash the board, and the drop still works (flow 4)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Gap org')
  const deal = await makeDeal(request, { organization_id: org.id, stage: 'Proposal', value: 12_000 })
  await page.goto('/pipeline')
  await expect(card(page, deal.id)).toBeVisible()
  const from = (await card(page, deal.id).boundingBox())!
  const proposal = (await column(page, 'Proposal').boundingBox())!
  const negotiation = (await column(page, 'Negotiation').boundingBox())!
  const gapX = (proposal.x + proposal.width + negotiation.x) / 2

  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 12, from.y + from.height / 2 + 12, { steps: 4 })
  // slide down the whole gap: the card's rectangle straddles both columns at every height
  for (let y = 250; y <= 850; y += 25) await page.mouse.move(gapX, y, { steps: 2 })
  await page.waitForTimeout(300)
  await expect(page.getByTestId('count-Proposal')).toBeVisible() // the board is still on screen

  await page.mouse.move(negotiation.x + negotiation.width / 2, negotiation.y + 120, { steps: 8 })
  await page.mouse.up()
  await expect(column(page, 'Negotiation').getByTestId(`card-${deal.id}`)).toBeVisible()
  await expect.poll(async () => (await getJson(request, `/deals/${deal.id}`)).stage).toBe('Negotiation')
})
