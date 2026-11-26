import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { organizations } from '../../api/organizations'
import type { Organization } from '../../api/types'
import { Button } from '../../components/Button'
import { DuplicateWarning } from '../../components/DuplicateWarning'
import { FieldError } from '../../components/FieldError'
import { SidePanel } from '../../components/SidePanel'
import form from '../../components/form.module.css'
import { messages } from '../../lib/messages'
import { showSaveError } from '../records/formErrors'
import { useDuplicateCheck } from '../records/useDuplicateCheck'
import {
  organizationSchema,
  toOrganizationBody,
  type OrganizationValues,
} from './organizationSchema'

interface Props {
  organization: Organization | null
  onClose: () => void
}

export function OrganizationForm({ organization, onClose }: Props) {
  const create = organizations.useCreate()
  const update = organizations.useUpdate()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<OrganizationValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? '',
      industry: organization?.industry ?? '',
      website: organization?.website ?? '',
      notes: organization?.notes ?? '',
    },
  })
  const { duplicates, check } = useDuplicateCheck((name) =>
    organizations.duplicates({ name, exclude_id: organization?.id }),
  )

  async function save(values: OrganizationValues) {
    const body = toOrganizationBody(values)
    try {
      if (organization) await update.mutateAsync({ id: organization.id, body })
      else await create.mutateAsync(body)
      toast.success(messages.saved('Organization'))
      onClose()
    } catch (error) {
      showSaveError(error, setError)
    }
  }

  const nameField = register('name')
  return (
    <SidePanel
      title={organization ? 'Edit organization' : 'New organization'}
      dirty={isDirty}
      onClose={onClose}
    >
      <form className={form.form} onSubmit={handleSubmit(save)} noValidate>
        <div className={form.field}>
          <label className={form.label} htmlFor="org-name">
            Name
          </label>
          <input
            id="org-name"
            className={form.control}
            aria-invalid={!!errors.name}
            {...nameField}
            onBlur={(event) => {
              nameField.onBlur(event)
              check(event.target.value)
            }}
          />
          <FieldError message={errors.name?.message} />
          <DuplicateWarning
            message={messages.duplicateName}
            duplicates={duplicates}
            basePath="/organizations"
          />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="org-industry">
            Industry
          </label>
          <input id="org-industry" className={form.control} {...register('industry')} />
          <FieldError message={errors.industry?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="org-website">
            Website
          </label>
          <input
            id="org-website"
            className={form.control}
            placeholder="acme.com"
            {...register('website')}
          />
          <FieldError message={errors.website?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="org-notes">
            Notes
          </label>
          <textarea id="org-notes" className={form.control} rows={4} {...register('notes')} />
        </div>
        <div className={form.actions}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            Save organization
          </Button>
        </div>
      </form>
    </SidePanel>
  )
}
