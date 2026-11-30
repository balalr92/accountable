import { getJson } from './api'
import { expect, test, useTheme } from './fixtures'

// Flow 8. The console fixture fails any test that logs a browser error, so this test only has to visit everything.
for (const mode of ['light', 'dark'] as const) {
  test(`no console errors on any page, form or dialog in ${mode} mode (flow 8)`, async ({ page, request }) => {
    await useTheme(page, mode)
    const org = (await getJson(request, '/organizations')).items[0]
    const contact = (await getJson(request, '/contacts')).items[0]
    const deal = (await getJson(request, '/deals')).items[0]

    for (const path of [
      '/',
      '/pipeline',
      '/deals',
      '/contacts',
      '/organizations',
      `/organizations/${org.id}`,
      `/contacts/${contact.id}`,
      `/deals/${deal.id}`,
    ]) {
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    }

    // every form opens and closes
    for (const [path, button, panel] of [
      ['/organizations', 'New organization', 'New organization'],
      ['/contacts', 'New contact', 'New contact'],
      ['/deals', 'New deal', 'New deal'],
    ] as const) {
      await page.goto(path)
      await page.getByRole('button', { name: button }).first().click()
      await expect(page.getByRole('dialog', { name: panel })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog', { name: panel })).toBeHidden()
    }

    // the edit forms and the delete dialogs
    for (const [path, noun] of [
      [`/organizations/${org.id}`, 'organization'],
      [`/contacts/${contact.id}`, 'contact'],
      [`/deals/${deal.id}`, 'deal'],
    ] as const) {
      await page.goto(path)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await expect(page.getByRole('dialog', { name: `Edit ${noun}` })).toBeVisible()
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: `Delete ${noun}` }).click()
      await expect(page.getByRole('alertdialog')).toBeVisible()
      await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
      await expect(page.getByRole('alertdialog')).toBeHidden()
    }

    // the board's own forms and the top bar search
    await page.goto('/pipeline')
    await page.getByRole('region', { name: 'Qualified column' }).getByRole('button', { name: 'Add deal' }).click()
    await expect(page.getByRole('dialog', { name: 'New deal' })).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('combobox', { name: 'Search everything' }).fill('a')
    await expect(page.getByRole('listbox', { name: 'Search results' })).toBeVisible()
  })
}
