import { getJson, makeContact, makeDeal, makeOrganization } from './api'
import { expect, test, unique } from './fixtures'

test('add, find, sort, edit and delete an organization (flow 2)', async ({ page }) => {
  const name = unique('Org')
  await page.goto('/organizations')

  // the columns from spec 4.4
  for (const heading of ['Name', 'Industry', 'Website', 'Contacts', 'Open deals value']) {
    await expect(page.getByRole('columnheader', { name: heading })).toBeVisible()
  }

  // a required-field error first, then a good save
  await page.getByRole('button', { name: 'New organization' }).click()
  const panel = page.getByRole('dialog', { name: 'New organization' })
  await panel.getByRole('button', { name: 'Save organization' }).click()
  await expect(panel.getByText('This field is required')).toBeVisible()
  await panel.getByLabel('Name').fill(name)
  await panel.getByLabel('Industry').fill('Testing')
  await panel.getByLabel('Website').fill('e2e-test.com')
  await panel.getByRole('button', { name: 'Save organization' }).click()
  await expect(page.getByText('Organization saved')).toBeVisible()
  await expect(panel).toBeHidden()

  // find it by search; the URL keeps the search (R-23)
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill(name)
  const row = page.getByRole('row', { name: new RegExp(name) })
  await expect(row).toHaveCount(1)
  await expect(page).toHaveURL(/q=E2E/)
  await expect(row).toContainText('e2e-test.com')

  // sort both ways with an arrow, then back to the default
  const heading = page.getByRole('columnheader', { name: 'Name' })
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'ascending')
  await expect(page).toHaveURL(/sort=name/)
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'descending')
  await expect(page).toHaveURL(/order=desc/)
  await heading.getByRole('button').click()
  await expect(heading).not.toHaveAttribute('aria-sort', /.+/)

  // sort and search survive a reload and Back
  await heading.getByRole('button').click()
  await page.reload()
  await expect(page).toHaveURL(/sort=name/)
  await expect(page.getByRole('searchbox', { name: 'Search organizations' })).toHaveValue(name)
  await row.click()
  await expect(page).toHaveURL(/\/organizations\/\d+/)
  await page.goBack()
  await expect(page).toHaveURL(/q=E2E.*sort=name|sort=name.*q=E2E/)

  // open, edit, reload and see the edit
  await row.click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('dialog', { name: 'Edit organization' }).getByLabel('Industry').fill('Edited industry')
  await page.getByRole('button', { name: 'Save organization' }).click()
  await expect(page.getByText('Organization saved')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Edited industry')).toBeVisible()
})

test('empty search shows the empty state and Clear search brings the rows back (flow 2)', async ({ page }) => {
  await page.goto('/organizations?q=zzzznomatch')
  await expect(page.getByText('No organizations match "zzzznomatch".')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.getByRole('row').nth(1)).toBeVisible()
  await expect(page).not.toHaveURL(/q=/)
})

test('deleting names what happens to linked records and keeps them (flow 2)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Delete me')
  const [first, second] = [
    await makeContact(request, { organization_id: org.id }),
    await makeContact(request, { organization_id: org.id }),
  ]
  const deal = await makeDeal(request, { organization_id: org.id })

  await page.goto(`/organizations?q=${encodeURIComponent(org.name)}`)
  const row = page.getByRole('row', { name: new RegExp(org.name) })
  await row.hover()
  await row.getByRole('button', { name: 'Delete organization' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText(`Delete "${org.name}"?`)
  await expect(dialog).toContainText('Its 2 contacts and 1 deal will be kept, with no organization.')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(row).toHaveCount(1)

  await row.hover()
  await row.getByRole('button', { name: 'Delete organization' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete organization' }).click()
  await expect(page.getByText('Organization deleted')).toBeVisible()
  await page.reload()
  await expect(row).toHaveCount(0)

  expect((await getJson(request, `/contacts/${first.id}`)).organization_id).toBeNull()
  expect((await getJson(request, `/contacts/${second.id}`)).organization_id).toBeNull()
  expect((await getJson(request, `/deals/${deal.id}`)).organization_id).toBeNull()
})
