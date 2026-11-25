import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { deals } from '../../api/deals'
import { organizations } from '../../api/organizations'
import { searchContacts, searchOrganizations } from '../../api/pickers'
import type { Deal } from '../../api/types'
import { Button } from '../../components/Button'
import { Combobox, type Option } from '../../components/Combobox'
import { FieldError } from '../../components/FieldError'
import { MoneyInput } from '../../components/MoneyInput'
import { SidePanel } from '../../components/SidePanel'
import form from '../../components/form.module.css'
import { addDays, today } from '../../lib/dates'
import { messages } from '../../lib/messages'
import { STAGES, usualProbability, type Stage } from '../../lib/stages'
import { showSaveError } from '../records/formErrors'
import { isReopening, makeDealSchema, toDealBody, type DealValues } from './dealSchema'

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
  const probabilityEdited = useRef(false)
  const startStage = deal?.stage ?? stage ?? 'New'

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<DealValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: deal?.name ?? '',
      organization: deal?.organization_id ? { id: deal.organization_id, label: deal.organization_name ?? '' } : null,
      contact: deal?.contact_id ? { id: deal.contact_id, label: deal.contact_name ?? '' } : null,
      stage: startStage,
      value: deal?.value ?? null,
      probability: String(deal?.probability ?? usualProbability(startStage)),
      close_date: deal?.close_date ?? addDays(today(), 30),
    },
  })

  const chosenStage = watch('stage')
  const chosenOrganization = watch('organization')
  const reopening = isReopening(originalStage, chosenStage)
  const orphan = deal !== null && deal.organization_id === null
  const people = organizations.useDetail(chosenOrganization?.id ?? null)
  const pinned: Option[] = (people.data?.contacts ?? []).map((c) => ({ id: c.id, label: c.name, hint: c.job_title }))

  async function save(values: DealValues) {
    const body = toDealBody(values, probabilityEdited.current)
    try {
      if (deal) await update.mutateAsync({ id: deal.id, body })
      else await create.mutateAsync(body)
      toast.success(messages.saved('Deal'))
      onClose()
    } catch (error) {
      showSaveError(error, setError)
    }
  }

  const stageField = register('stage')
  const probabilityField = register('probability')
  return (
    <SidePanel title={deal ? 'Edit deal' : 'New deal'} dirty={isDirty} onClose={onClose}>
      <form className={form.form} onSubmit={handleSubmit(save)} noValidate>
        <div className={form.field}>
          <label className={form.label} htmlFor="deal-name">
            Name
          </label>
          <input id="deal-name" className={form.control} autoFocus aria-invalid={!!errors.name} {...register('name')} />
          <FieldError message={errors.name?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="deal-org">
            Organization
          </label>
          {orphan && !chosenOrganization && <p className={form.notice}>{messages.noOrganization}</p>}
          <Controller
            control={control}
            name="organization"
            render={({ field }) => (
              <Combobox
                id="deal-org"
                value={field.value}
                onChange={(option) => {
                  field.onChange(option)
                  setValue('contact', null)
                }}
                search={searchOrganizations}
                queryKey="organizations"
                placeholder="Search organizations"
                invalid={!!errors.organization}
              />
            )}
          />
          <FieldError message={errors.organization?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="deal-contact">
            Main contact
          </label>
          <Controller
            control={control}
            name="contact"
            render={({ field }) => (
              <Combobox
                id="deal-contact"
                value={field.value}
                onChange={field.onChange}
                search={searchContacts}
                queryKey="contacts"
                placeholder="Search contacts"
                pinned={pinned}
                pinnedLabel="At this organization"
              />
            )}
          />
        </div>
        <div className={form.row}>
          <div className={form.field}>
            <label className={form.label} htmlFor="deal-stage">
              Stage
            </label>
            <select
              id="deal-stage"
              className={form.control}
              {...stageField}
              onChange={(event) => {
                stageField.onChange(event)
                probabilityEdited.current = false
                setValue('probability', String(usualProbability(event.target.value)), { shouldDirty: false })
              }}
            >
              {STAGES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className={form.field}>
            <label className={form.label} htmlFor="deal-probability">
              Probability (%)
            </label>
            <input
              id="deal-probability"
              className={`${form.control} num`}
              inputMode="numeric"
              aria-invalid={!!errors.probability}
              {...probabilityField}
              onChange={(event) => {
                probabilityEdited.current = true
                probabilityField.onChange(event)
              }}
            />
            <p className={form.hint}>
              Usual for {chosenStage}: {usualProbability(chosenStage)}%
            </p>
            <FieldError message={errors.probability?.message} />
          </div>
        </div>
        <div className={form.row}>
          <div className={form.field}>
            <label className={form.label} htmlFor="deal-value">
              Value
            </label>
            <Controller
              control={control}
              name="value"
              render={({ field }) => (
                <MoneyInput id="deal-value" value={field.value} onChange={field.onChange} onBlur={field.onBlur} aria-invalid={!!errors.value} />
              )}
            />
            <FieldError message={errors.value?.message} />
          </div>
          <div className={form.field}>
            <label className={form.label} htmlFor="deal-close">
              Close date
            </label>
            <input
              id="deal-close"
              type="date"
              className={`${form.control} ${reopening ? form.marked : ''}`}
              aria-invalid={!!errors.close_date}
              {...register('close_date')}
            />
            {reopening && !errors.close_date && <p className={form.hint}>Pick a new close date to reopen this deal.</p>}
            <FieldError message={errors.close_date?.message} />
          </div>
        </div>
        <div className={form.actions}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            Save deal
          </Button>
        </div>
      </form>
    </SidePanel>
  )
}
