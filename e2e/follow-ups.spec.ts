import { dayFromToday, makeActivity, makeContact, makeDeal, patchDeal } from './api'
import { expect, test, unique } from './fixtures'

test('log a call with a follow-up, tick it on the dashboard, untick it in the timeline (flow 6)', async ({ page, request }) => {
  const contact = await makeContact(request)
  const description = unique('Walked through the proposal')
  await page.goto(`/contacts/${contact.id}`)

  await page.getByText('Call', { exact: true }).click()
  await page.getByLabel('What happened').fill(description)
  await page.getByLabel('Follow up (optional)').fill(dayFromToday(1))
  await page.getByRole('button', { name: 'Log activity' }).click()
  await expect(page.getByText('Activity logged')).toBeVisible()
  const first = page.getByTestId('timeline-item').first()
  await expect(first).toContainText(description)
  await expect(first).toContainText('Call')
  await expect(first).toContainText('Follow up')

  // it is on the dashboard's Upcoming tab
  await page.goto('/')
  await page.getByRole('tab', { name: /Upcoming/ }).click()
  const item = page.getByTestId('follow-up').filter({ hasText: description })
  await expect(item).toHaveCount(1)
  await expect(item).toContainText(contact.name)

  // ticking fades it out and it stays gone after a reload
  await page.getByRole('checkbox', { name: `Mark done: ${description}` }).click()
  await expect(item).toHaveCount(0)
  await page.reload()
  await page.getByRole('tab', { name: /Upcoming/ }).click()
  await expect(item).toHaveCount(0)

  // unticking in the timeline puts it back on the dashboard (R-15)
  await page.goto(`/contacts/${contact.id}`)
  const box = page.getByTestId('timeline-item').first().getByRole('checkbox', { name: 'Follow-up done' })
  await expect(box).toBeChecked()
  await box.click()
  await expect(box).not.toBeChecked()
  await page.goto('/')
  await page.getByRole('tab', { name: /Upcoming/ }).click()
  await expect(item).toHaveCount(1)
})

test('edit and delete an activity in a timeline (flow 6)', async ({ page, request }) => {
  const contact = await makeContact(request)
  const note = await makeActivity(request, { contact_id: contact.id, description: 'Original text' })
  await page.goto(`/contacts/${contact.id}`)
  await expect(page.getByTestId('timeline-item')).toHaveCount(1)
  const item = page.getByTestId('timeline-item').first()
  await item.hover()
  await item.getByRole('button', { name: 'Edit activity' }).click()
  await item.getByLabel('Description').fill('Edited text')
  await item.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Activity saved')).toBeVisible()
  await expect(page.getByTestId('timeline-item').filter({ hasText: 'Edited text' })).toHaveCount(1)

  const edited = page.getByTestId('timeline-item').filter({ hasText: 'Edited text' })
  await edited.hover()
  await edited.getByRole('button', { name: 'Delete activity' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete activity' }).click()
  await expect(page.getByText('Activity deleted')).toBeVisible()
  await expect(edited).toHaveCount(0)
  expect((await request.get(`/api/contacts/${contact.id}`)).ok()).toBe(true)
  expect(note.id).toBeGreaterThan(0)
})

test('a stage-change entry has no edit or delete, and a contact page links to the deal (flow 6)', async ({ page, request }) => {
  const contact = await makeContact(request)
  const deal = await makeDeal(request, { contact_id: contact.id, stage: 'Proposal' })
  await patchDeal(request, deal.id, { stage: 'Negotiation' })

  await page.goto(`/deals/${deal.id}`)
  const entry = page.getByTestId('timeline-item').filter({ hasText: 'Moved from Proposal to Negotiation' })
  await expect(entry).toHaveCount(1)
  await entry.hover()
  await expect(entry.getByRole('button', { name: 'Edit activity' })).toHaveCount(0)
  await expect(entry.getByRole('button', { name: 'Delete activity' })).toHaveCount(0)

  await page.goto(`/contacts/${contact.id}`)
  const onContact = page.getByTestId('timeline-item').filter({ hasText: 'Moved from Proposal to Negotiation' })
  await expect(onContact).toHaveCount(1)
  await onContact.getByRole('link', { name: deal.name }).click()
  await expect(page).toHaveURL(new RegExp(`/deals/${deal.id}$`))
})
