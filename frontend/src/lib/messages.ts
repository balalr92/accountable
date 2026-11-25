/** Every toast and form message in one place (spec 4.10). No exclamation marks. */

export type Noun = 'Organization' | 'Contact' | 'Deal' | 'Activity'

export const messages = {
  saved: (noun: Noun) => `${noun} saved`,
  deleted: (noun: Noun) => `${noun} deleted`,
  activityLogged: 'Activity logged',
  saveFailed: "Couldn't save. Check the fields marked in red.",
  deleteFailed: "Couldn't delete. Try again.",
  moveFailed: "Couldn't move the deal. Try again.",
  loadFailed: "Couldn't load this page. Try again.",
  required: 'This field is required',
  invalidEmail: 'Enter a valid email address',
  emailOrPhone: 'Add an email or a phone number',
  noOrganization: 'This deal has no organization. Pick one to save it.',
  reopenDate: 'Pick a new close date of today or later to reopen this deal',
  discardTitle: 'Discard changes?',
  discardBody: 'You have changes that are not saved.',
  duplicateEmail: 'A contact with this email already exists',
  duplicateName: 'An organization with this name already exists',
} as const

export function noResults(search: string, plural: string): string {
  return search ? `No ${plural} match "${search}".` : `No ${plural} yet.`
}
