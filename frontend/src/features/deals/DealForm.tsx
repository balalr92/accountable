import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { deals } from '../../api/deals'
import type { Deal } from '../../api/types'
import { Button } from '../../components/Button'
import { SidePanel } from '../../components/SidePanel'
import form from '../../components/form.module.css'
import { today } from '../../lib/dates'
import { messages } from '../../lib/messages'
import type { Stage } from '../../lib/stages'
import { showSaveError } from '../records/formErrors'
import {
  ContactField,
  NameField,
  OrganizationField,
  StageAndProbabilityFields,
  ValueAndCloseDateFields,
} from './DealFields'
import { dealDefaults, makeDealSchema, toDealBody, type DealValues } from './dealSchema'

interface Props {
  deal: Deal | null
  /** The stage to start a new deal at, when added from a board column. */
  stage?: Stage
  onClose: () => void
}

export function DealForm({ deal, stage, onClose }: Props) {
  const create = deals.useCreate()
  const update = deals.useUpdate()
  const originalStage = deal?.stage ?? null
  const schema = useMemo(() => makeDealSchema({ originalStage, today: today() }), [originalStage])
  const [probabilityEdited, setProbabilityEdited] = useState(false)
  const dealForm = useForm<DealValues>({
    resolver: zodResolver(schema),
    defaultValues: dealDefaults(deal, stage),
  })
  const { handleSubmit, setError, formState } = dealForm

  async function save(values: DealValues) {
    const body = toDealBody(values, probabilityEdited)
    try {
      if (deal) await update.mutateAsync({ id: deal.id, body })
      else await create.mutateAsync(body)
      toast.success(messages.saved('Deal'))
      onClose()
    } catch (error) {
      showSaveError(error, setError)
    }
  }

  return (
    <SidePanel title={deal ? 'Edit deal' : 'New deal'} dirty={formState.isDirty} onClose={onClose}>
      <form className={form.form} onSubmit={handleSubmit(save)} noValidate>
        <NameField form={dealForm} />
        <OrganizationField
          form={dealForm}
          orphan={deal !== null && deal.organization_id === null}
        />
        <ContactField form={dealForm} />
        <StageAndProbabilityFields form={dealForm} onProbabilityEdit={setProbabilityEdited} />
        <ValueAndCloseDateFields form={dealForm} originalStage={originalStage} />
        <div className={form.actions}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={formState.isSubmitting}>
            Save deal
          </Button>
        </div>
      </form>
    </SidePanel>
  )
}
