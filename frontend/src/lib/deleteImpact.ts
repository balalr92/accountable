/** The delete dialog's sentence for each kind of record (R-13). */

export type RecordKind = 'organization' | 'contact' | 'deal'

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

function joinParts(parts: string[]): string {
  return parts.length === 2 ? `${parts[0]} and ${parts[1]}` : parts[0]
}

function organization(impact: Record<string, number>): string {
  const parts = []
  if (impact.contacts) parts.push(plural(impact.contacts, 'contact', 'contacts'))
  if (impact.deals) parts.push(plural(impact.deals, 'deal', 'deals'))
  if (!parts.length) return 'No contacts or deals are linked to it.'
  return `Its ${joinParts(parts)} will be kept, with no organization.`
}

function contact(impact: Record<string, number>): string {
  const sentences = []
  if (impact.activities)
    sentences.push(`Its ${plural(impact.activities, 'activity', 'activities')} will be deleted.`)
  if (impact.deals) {
    const subject = impact.deals === 1 ? 'Its 1 deal' : `Its ${impact.deals} deals`
    sentences.push(`${subject} will be kept, with no main contact.`)
  }
  return sentences.length ? sentences.join(' ') : 'Nothing else is linked to it.'
}

function deal(impact: Record<string, number>): string {
  if (!impact.activities) return 'It has no activities.'
  return `Its ${plural(impact.activities, 'activity', 'activities')}, including stage changes, will be deleted.`
}

export function deleteImpactSentence(kind: RecordKind, impact: Record<string, number>): string {
  if (kind === 'organization') return organization(impact)
  if (kind === 'contact') return contact(impact)
  return deal(impact)
}
