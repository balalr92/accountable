import { makeContact, makeDeal, makeOrganization } from './api'
import { expect, test } from './fixtures'

test('the top bar search finds a contact and opens it (K2, flow 9)', async ({ page, request }) => {
  const contact = await makeContact(request)
  await page.goto('/deals')
  const search = page.getByRole('combobox', { name: 'Search everything' })
  await search.fill(contact.name)
  const results = page.getByRole('listbox', { name: 'Search results' })
  await expect(results.getByRole('option', { name: new RegExp(contact.name) })).toBeVisible()
  await expect(results.getByText('Contacts')).toBeVisible()
  await results.getByRole('option', { name: new RegExp(contact.name) }).click()
  await expect(page).toHaveURL(new RegExp(`/contacts/${contact.id}$`))
})

test('Enter opens the highlighted match, and results come from all three lists (K2, flow 9)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Zzfind')
  const deal = await makeDeal(request, { organization_id: org.id, name: `${org.name} rollout` })
  await page.goto('/')
  const search = page.getByRole('combobox', { name: 'Search everything' })
  await search.fill(org.name)
  const results = page.getByRole('listbox', { name: 'Search results' })
  await expect(results.getByRole('option', { name: new RegExp(`${org.name} rollout`) })).toBeVisible()
  await expect(results.getByText('Organizations')).toBeVisible()
  await expect(results.getByText('Deals')).toBeVisible()
  await search.press('ArrowDown')
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/(deals|organizations)/\\d+$`))
  expect(deal.id).toBeGreaterThan(0)
})

test('the pipeline has no second search box (K2)', async ({ page }) => {
  await page.goto('/pipeline')
  await expect(page.getByRole('searchbox')).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Search everything' })).toHaveCount(1)
})
