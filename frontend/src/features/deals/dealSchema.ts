import { z } from 'zod'
import type { DealBody } from '../../api/deals'
import type { Deal } from '../../api/types'
import { addDays, today } from '../../lib/dates'
import { messages } from '../../lib/messages'
import { STAGE_NAMES, isOpenStage, usualProbability, type Stage } from '../../lib/stages'
import { optionFor } from '../records/optionFor'

const optionSchema = z.object({ id: z.number(), label: z.string(), hint: z.string().nullish() })

interface Context {
  /** The stage the deal had when the form opened (None for a new deal). */
  originalStage: Stage | null
  today: string
}

/** Same rules as the server (R-16, R-17, R-18, R-28). */
export function makeDealSchema({ originalStage, today }: Context) {
  return z
    .object({
      name: z.string().trim().min(1, messages.required),
      organization: optionSchema.nullable(),
      contact: optionSchema.nullable(),
      stage: z.enum(STAGE_NAMES as [Stage, ...Stage[]]),
      value: z
        .number({ error: messages.required })
        .int('Whole dollars only')
        .min(0, "Value can't be negative")
        .nullable(),
      probability: z
        .string()
        .trim()
        .refine(
          (text) => text === '' || (/^\d+$/.test(text) && Number(text) <= 100),
          'Enter a whole number from 0 to 100',
        ),
      close_date: z.string().min(1, messages.required),
    })
    .superRefine((values, context) => {
      if (values.value === null) {
        context.addIssue({ code: 'custom', path: ['value'], message: messages.required })
      }
      if (!values.organization) {
        context.addIssue({ code: 'custom', path: ['organization'], message: messages.required })
      }
      if (isReopening(originalStage, values.stage) && values.close_date < today) {
        context.addIssue({ code: 'custom', path: ['close_date'], message: messages.reopenDate })
      }
    })
}

export type DealValues = z.infer<ReturnType<typeof makeDealSchema>>

function newDealDefaults(stage: Stage): DealValues {
  return {
    name: '',
    organization: null,
    contact: null,
    stage,
    value: null,
    probability: String(usualProbability(stage)),
    close_date: addDays(today(), 30),
  }
}

function existingDealDefaults(deal: Deal): DealValues {
  return {
    name: deal.name,
    organization: optionFor(deal.organization_id, deal.organization_name),
    contact: optionFor(deal.contact_id, deal.contact_name),
    stage: deal.stage,
    value: deal.value,
    probability: String(deal.probability),
    close_date: deal.close_date,
  }
}

/** What the form starts with: the deal's own values, or a new deal at `stage` (default New). */
export function dealDefaults(deal: Deal | null, stage: Stage = 'New'): DealValues {
  return deal ? existingDealDefaults(deal) : newDealDefaults(stage)
}

export function isReopening(originalStage: Stage | null, stage: Stage): boolean {
  return originalStage !== null && !isOpenStage(originalStage) && isOpenStage(stage)
}

/** `probability` goes only when the user typed one (K6); the server fills the usual one. */
export function toDealBody(values: DealValues, probabilityEdited: boolean): DealBody {
  const body: DealBody = {
    name: values.name,
    organization_id: values.organization?.id ?? null,
    contact_id: values.contact?.id ?? null,
    stage: values.stage,
    value: values.value ?? 0,
    close_date: values.close_date,
  }
  if (probabilityEdited && values.probability !== '') body.probability = Number(values.probability)
  return body
}
