import { z } from 'zod'
import { messages } from '../../lib/messages'

/** Same rules as the server (R-16, R-17). */
export const organizationSchema = z.object({
  name: z.string().trim().min(1, messages.required),
  industry: z.string().trim(),
  website: z.string().trim(),
  notes: z.string().trim(),
})

export type OrganizationValues = z.infer<typeof organizationSchema>

const orNull = (text: string) => (text === '' ? null : text)

export function toOrganizationBody(values: OrganizationValues) {
  return {
    name: values.name,
    industry: orNull(values.industry),
    website: orNull(values.website),
    notes: orNull(values.notes),
  }
}
