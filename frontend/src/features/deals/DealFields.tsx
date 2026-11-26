import { Controller, useWatch, type UseFormReturn } from 'react-hook-form'
import { organizations } from '../../api/organizations'
import { searchContacts, searchOrganizations } from '../../api/pickers'
import { Combobox, type Option } from '../../components/Combobox'
import { FieldError } from '../../components/FieldError'
import { MoneyInput } from '../../components/MoneyInput'
import form from '../../components/form.module.css'
import { messages } from '../../lib/messages'
import { STAGES, usualProbability, type Stage } from '../../lib/stages'
import { isReopening, type DealValues } from './dealSchema'

interface FieldProps {
  form: UseFormReturn<DealValues>
}

export function NameField({ form: { register, formState } }: FieldProps) {
  return (
    <div className={form.field}>
      <label className={form.label} htmlFor="deal-name">
        Name
      </label>
      <input
        id="deal-name"
        className={form.control}
        aria-invalid={!!formState.errors.name}
        {...register('name')}
      />
      <FieldError message={formState.errors.name?.message} />
    </div>
  )
}

export function OrganizationField({
  form: { control, setValue, formState },
  orphan,
}: FieldProps & { orphan: boolean }) {
  const chosen = useWatch({ control, name: 'organization' })
  return (
    <div className={form.field}>
      <label className={form.label} htmlFor="deal-org">
        Organization
      </label>
      {orphan && !chosen && <p className={form.notice}>{messages.noOrganization}</p>}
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
            invalid={!!formState.errors.organization}
          />
        )}
      />
      <FieldError message={formState.errors.organization?.message} />
    </div>
  )
}

export function ContactField({ form: { control } }: FieldProps) {
  const chosen = useWatch({ control, name: 'organization' })
  const people = organizations.useDetail(chosen?.id ?? null)
  const pinned: Option[] = (people.data?.contacts ?? []).map((c) => ({
    id: c.id,
    label: c.name,
    hint: c.job_title,
  }))
  return (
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
  )
}

interface StageProps extends FieldProps {
  /** Says whether the user typed the probability, so the server's usual one can apply. */
  onProbabilityEdit: (edited: boolean) => void
}

export function StageAndProbabilityFields({
  form: { register, control, setValue, formState },
  onProbabilityEdit,
}: StageProps) {
  const chosenStage = useWatch({ control, name: 'stage' })
  const stageField = register('stage')
  const probabilityField = register('probability')
  return (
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
            onProbabilityEdit(false)
            setValue('probability', String(usualProbability(event.target.value)), {
              shouldDirty: false,
            })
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
          aria-invalid={!!formState.errors.probability}
          {...probabilityField}
          onChange={(event) => {
            onProbabilityEdit(true)
            probabilityField.onChange(event)
          }}
        />
        <p className={form.hint}>
          Usual for {chosenStage}: {usualProbability(chosenStage)}%
        </p>
        <FieldError message={formState.errors.probability?.message} />
      </div>
    </div>
  )
}

export function ValueAndCloseDateFields({
  form: { register, control, formState },
  originalStage,
}: FieldProps & { originalStage: Stage | null }) {
  const chosenStage = useWatch({ control, name: 'stage' })
  const { errors } = formState
  const reopening = isReopening(originalStage, chosenStage)
  return (
    <div className={form.row}>
      <div className={form.field}>
        <label className={form.label} htmlFor="deal-value">
          Value
        </label>
        <Controller
          control={control}
          name="value"
          render={({ field }) => (
            <MoneyInput
              id="deal-value"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-invalid={!!errors.value}
            />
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
        {reopening && !errors.close_date && (
          <p className={form.hint}>Pick a new close date to reopen this deal.</p>
        )}
        <FieldError message={errors.close_date?.message} />
      </div>
    </div>
  )
}
