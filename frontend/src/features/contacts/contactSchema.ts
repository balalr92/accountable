import { z } from 'zod'
import type { ContactBody } from '../../api/contacts'
import type { Contact } from '../../api/types'
import { messages } from '../../lib/messages'
import { optionFor } from '../records/optionFor'

const optionSchema = z.object({ id: z.number(), label: z.string(), hint: z.string().nullish() })

const emailText = z
  .string()
  .trim()
  .refine((value) => value === '' || z.email().safeParse(value).success, messages.invalidEmail)

/** Same rules as the server (R-16, R-17): a name, a status, and an email or a phone. */
export const contactSchema = z
  .object({
    name: z.string().trim().min(1, messages.required),
    email: emailText,
    phone: z.string().trim(),
    job_title: z.string().trim(),
    organization: optionSchema.nullable(),
    status: z.enum(['lead', 'qualified', 'customer']),
  })
  .refine((values) => values.email !== '' || values.phone !== '', {
    path: ['email'],
    message: messages.emailOrPhone,
  })

export type ContactValues = z.infer<typeof contactSchema>

export function contactDefaults(contact: Contact | null): ContactValues {
  return {
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
    organization: optionFor(contact?.organization_id, contact?.organization_name),
    status: contact?.status ?? 'lead',
  }
}

const orNull = (text: string) => (text === '' ? null : text)

export function toContactBody(values: ContactValues): ContactBody {
  return {
    name: values.name,
    email: orNull(values.email),
    phone: orNull(values.phone),
    job_title: orNull(values.job_title),
    organization_id: values.organization?.id ?? null,
    status: values.status,
  }
}
