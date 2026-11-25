import { getJson, makeActivity, makeDeal, makeOrganization } from './api'
import { expect, test, unique } from './fixtures'

test('add, find, sort, edit and delete a deal (flow 2)', async ({ page, request }) => {
  const org = await makeOrganization(request, 'Deal org')
  const name = unique('Deal')
  await page.goto('/deals')
  for (const heading of ['Name', 'Organization', 'Stage', 'Value', 'Prob.', 'Expected revenue', 'Close date']) {
    await expect(page.getByRole('columnheader', { name: heading })).toBeVisible()
  }

  await page.getByRole('button', { name: 'New deal' }).first().click()
  const panel = page.getByRole('dialog', { name: 'New deal' })
  await panel.getByRole('button', { name: 'Save deal' }).click()
  await expect(panel.getByText('This field is required').first()).toBeVisible()

  await panel.getByLabel('Name').fill(name)
  await panel.getByLabel('Organization').fill(org.name)
  await panel.getByRole('option', { name: new RegExp(org.name) }).click()
  await panel.getByLabel('Stage').selectOption('Proposal')
  await expect(panel.getByText('Usual for Proposal: 40%')).toBeVisible()
  await expect(panel.getByLabel('Probability (%)')).toHaveValue('40')
  await panel.getByLabel('Value').fill('48000')
  await expect(panel.getByLabel('Value')).toHaveValue('48,000')
  await panel.getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByText('Deal saved')).toBeVisible()

  await page.getByRole('searchbox', { name: 'Search deals' }).fill(name)
  const row = page.getByRole('row', { name: new RegExp(name) })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('Proposal')
  await expect(row).toContainText('$48,000')
  await expect(row).toContainText('40%')
  await expect(row).toContainText('$19,200')

  const heading = page.getByRole('columnheader', { name: 'Value' })
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'ascending')
  await heading.getByRole('button').click()
  await expect(heading).toHaveAttribute('aria-sort', 'descending')
  await heading.getByRole('button').click()
  await expect(heading).not.toHaveAttribute('aria-sort', /.+/)

  await row.click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
  await page.getByRole('button', { name: 'Edit' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit deal' })
  await edit.getByLabel('Name').fill(`${name} edited`)
  await edit.getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByText('Deal saved')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: `${name} edited` })).toBeVisible()

  await page.goto(`/deals?q=${encodeURIComponent(name)}`)
  const edited = page.getByRole('row', { name: new RegExp(`${name} edited`) })
  await edited.hover()
  await edited.getByRole('button', { name: 'Delete deal' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('It has no activities.')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(edited).toHaveCount(1)
  await edited.hover()
  await edited.getByRole('button', { name: 'Delete deal' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete deal' }).click()
  await expect(page.getByText('Deal deleted')).toBeVisible()
  await page.reload()
  await expect(edited).toHaveCount(0)
})

test('the delete dialog counts a deal\'s activities, and they go with it (flow 2)', async ({ page, request }) => {
  const deal = await makeDeal(request)
  await makeActivity(request, { deal_id: deal.id })
  await makeActivity(request, { deal_id: deal.id })
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Delete deal' }).click()
  await expect(page.getByRole('alertdialog')).toContainText('Its 2 activities, including stage changes, will be deleted.')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete deal' }).click()
  await expect(page).toHaveURL(/\/deals$/)
  expect((await request.get(`/api/deals/${deal.id}`)).status()).toBe(404)
})

test('rows per page, sort and search stay in the URL through reload and Back (R-23)', async ({ page }) => {
  await page.goto('/deals')
  await page.getByLabel('Rows per page').selectOption('50')
  await expect(page).toHaveURL(/page_size=50/)
  await expect(page.locator('tbody tr')).toHaveCount(50)

  await page.getByRole('columnheader', { name: 'Value' }).getByRole('button').click()
  await page.getByRole('columnheader', { name: 'Value' }).getByRole('button').click()
  await expect(page).toHaveURL(/sort=value/)
  await expect(page).toHaveURL(/order=desc/)
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page).toHaveURL(/page=2/)

  await page.reload()
  await expect(page.getByLabel('Rows per page')).toHaveValue('50')
  await expect(page.getByText(/Page 2 of/)).toBeVisible()

  await page.getByRole('row').nth(1).click()
  await expect(page).toHaveURL(/\/deals\/\d+/)
  await page.goBack()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByLabel('Rows per page')).toHaveValue('50')
})

test('a failed save shows the red-fields message, and a server error sits under its field (flow 2)', async ({ page, request, allowedErrors }) => {
  allowedErrors.push(/422/)
  const org = await makeOrganization(request, 'Fail org')
  await page.route('**/api/deals?*', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({
          status: 422,
          json: { detail: [{ loc: ['body', 'name'], msg: 'Value error, Name is taken', type: 'value_error' }] },
        })
      : route.continue(),
  )
  await page.goto('/deals')
  await page.getByRole('button', { name: 'New deal' }).first().click()
  const panel = page.getByRole('dialog', { name: 'New deal' })
  await panel.getByLabel('Name').fill(unique('Deal'))
  await panel.getByLabel('Organization').fill(org.name)
  await panel.getByRole('option', { name: new RegExp(org.name) }).click()
  await panel.getByLabel('Value').fill('1000')
  await panel.getByRole('button', { name: 'Save deal' }).click()
  await expect(page.getByText("Couldn't save. Check the fields marked in red.")).toBeVisible()
  await expect(panel.getByText('Name is taken')).toBeVisible()
})

test('stage filter and Late only (flow 2)', async ({ page, request }) => {
  const late = await makeDeal(request, { stage: 'New', close_date: '2020-01-01' })
  await page.goto('/deals')
  await page.getByLabel('Stage').selectOption('New')
  await expect(page).toHaveURL(/stage=New/)
  await expect(page.locator('tbody tr', { hasNotText: 'New' })).toHaveCount(0)
  await page.getByLabel('Late only').click()
  await expect(page.getByLabel('Late only')).toBeChecked()
  await expect(page).toHaveURL(/late=true/)
  await expect(page.getByRole('row', { name: new RegExp(late.name) })).toContainText('Late')
  await expect(page.locator('tbody tr', { hasNotText: 'Late' })).toHaveCount(0)
  expect(await getJson(request, `/deals/${late.id}`)).toMatchObject({ is_late: true })
})
