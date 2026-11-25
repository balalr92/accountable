import { getJson, makeContact, makeDeal, makeOrganization } from './api'
import { expect, test, unique } from './fixtures'

test('add, find, sort, edit and delete a contact (flow 2)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Contact org')
  const name = unique('Contact')
  await page.goto('/contacts')
  for (const heading of ['Name', 'Status', 'Organization', 'Job title', 'Email', 'Phone']) {
    await expect(page.getByRole('columnheader', { name: heading })).toBeVisible()
  }

  // a required-field error first
  await page.getByRole('button', { name: 'New contact' }).click()
  const panel = page.getByRole('dialog', { name: 'New contact' })
  await panel.getByRole('button', { name: 'Save contact' }).click()
  await expect(panel.getByText('This field is required')).toBeVisible()
  await expect(panel.getByText('Add an email or a phone number')).toBeVisible()

  await panel.getByLabel('Name').fill(name)
  await panel.getByLabel('Phone').fill(' +1 (415) 555-0134 x12 ')
  await panel.getByLabel('Job title').fill('Head of Testing')
  await panel.getByLabel('Status').selectOption('qualified')
  await panel.getByLabel('Organization').fill(org.name)
  await panel.getByRole('option', { name: new RegExp(org.name) }).click()
  await panel.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('Contact saved')).toBeVisible()

  // find, with the phone kept as typed apart from the outer spaces
  await page.getByRole('searchbox', { name: 'Search contacts' }).fill(name)
  const row = page.getByRole('row', { name: new RegExp(name) })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('Qualified')
  await expect(row).toContainText(org.name)
  await expect(row).toContainText('+1 (415) 555-0134 x12')

  const heading = page.getByRole('columnheader', { name: 'Email' })
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'ascending')
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'descending')
  await heading.getByRole('button').click()
  await expect(heading).not.toHaveAttribute('aria-sort', /.+/)

  // open it, edit it, reload
  await row.click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByRole('dialog', { name: 'Edit contact' }).getByLabel('Job title').fill('Edited title')
  await page.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('Contact saved')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Edited title')).toBeVisible()

  // delete from the row; the dialog names its activities and deals
  await page.goto(`/contacts?q=${encodeURIComponent(name)}`)
  await row.hover()
  await row.getByRole('button', { name: 'Delete contact' }).click()
  const dialog = page.getByRole('alertdialog')
  await expect(dialog).toContainText(`Delete "${name}"?`)
  await expect(dialog).toContainText('Nothing else is linked to it.')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(row).toHaveCount(1)
  await row.hover()
  await row.getByRole('button', { name: 'Delete contact' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete contact' }).click()
  await expect(page.getByText('Contact deleted')).toBeVisible()
  await page.reload()
  await expect(row).toHaveCount(0)
})

test('deleting a contact says what stays: its deals, with no main contact (flow 2)', async ({ page, request }) => {
  const contact = await makeContact(request)
  const deal = await makeDeal(request, { contact_id: contact.id })
  await page.goto(`/contacts/${contact.id}`)
  await page.getByRole('button', { name: 'Delete contact' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Its 1 deal will be kept, with no main contact.')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete contact' }).click()
  await expect(page).toHaveURL(/\/contacts$/)
  expect((await getJson(request, `/deals/${deal.id}`)).contact_id).toBeNull()
})

test('a duplicate email shows a warning with a link, and still saves (R-27)', async ({ page, request }) => {
  const existing = await makeContact(request)
  const email = (await getJson(request, `/contacts/${existing.id}`)).email as string
  await page.goto('/contacts')
  await page.getByRole('button', { name: 'New contact' }).click()
  const panel = page.getByRole('dialog', { name: 'New contact' })
  await panel.getByLabel('Name').fill(unique('Twin'))
  await panel.getByLabel('Email').fill(email.toUpperCase())
  await panel.getByLabel('Name').click()
  await expect(panel.getByTestId('duplicate-warning')).toContainText('A contact with this email already exists')
  await expect(panel.getByRole('link', { name: existing.name })).toHaveAttribute('href', `/contacts/${existing.id}`)
  await panel.getByRole('button', { name: 'Save contact' }).click()
  await expect(page.getByText('Contact saved')).toBeVisible()
})

test('filter contacts by status (flow 3)', async ({ page, request }) => {
  for (const [label, status] of [['Lead', 'lead'], ['Qualified', 'qualified'], ['Customer', 'customer']] as const) {
    await page.goto('/contacts')
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`status=${status}`))
    const expected = (await getJson(request, `/contacts?status=${status}`)).total as number
    await expect(page.getByText(new RegExp(`1-\\d+ of ${expected}$`))).toBeVisible()
    await expect(page.locator('tbody tr', { hasNotText: label })).toHaveCount(0)
    await expect(page.getByRole('button', { name: label, exact: true })).toHaveAttribute('aria-pressed', 'true')

    await page.reload()
    await expect(page.getByRole('button', { name: label, exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('tbody tr', { hasNotText: label })).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await expect(page).not.toHaveURL(/status=/)
})
