import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { contacts } from '../../api/contacts'
import { searchOrganizations } from '../../api/pickers'
import type { Contact } from '../../api/types'
import { Button } from '../../components/Button'
import { Combobox } from '../../components/Combobox'
import { DuplicateWarning } from '../../components/DuplicateWarning'
import { FieldError } from '../../components/FieldError'
import { SidePanel } from '../../components/SidePanel'
import form from '../../components/form.module.css'
import { messages } from '../../lib/messages'
import { showSaveError } from '../records/formErrors'
import { useDuplicateCheck } from '../records/useDuplicateCheck'
import { contactSchema, toContactBody, type ContactValues } from './contactSchema'

interface Props {
  contact: Contact | null
  onClose: () => void
}

export function ContactForm({ contact, onClose }: Props) {
  const create = contacts.useCreate()
  const update = contacts.useUpdate()
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: contact?.name ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      job_title: contact?.job_title ?? '',
      organization: contact?.organization_id ? { id: contact.organization_id, label: contact.organization_name ?? '' } : null,
      status: contact?.status ?? 'lead',
    },
  })
  const { duplicates, check } = useDuplicateCheck((email) => contacts.duplicates({ email, exclude_id: contact?.id }))

  async function save(values: ContactValues) {
    const body = toContactBody(values)
    try {
      if (contact) await update.mutateAsync({ id: contact.id, body })
      else await create.mutateAsync(body)
      toast.success(messages.saved('Contact'))
      onClose()
    } catch (error) {
      showSaveError(error, setError, 'email')
    }
  }

  const email = register('email')
  return (
    <SidePanel title={contact ? 'Edit contact' : 'New contact'} dirty={isDirty} onClose={onClose}>
      <form className={form.form} onSubmit={handleSubmit(save)} noValidate>
        <div className={form.field}>
          <label className={form.label} htmlFor="contact-name">
            Name
          </label>
          <input id="contact-name" className={form.control} autoFocus aria-invalid={!!errors.name} {...register('name')} />
          <FieldError message={errors.name?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="contact-status">
            Status
          </label>
          <select id="contact-status" className={form.control} {...register('status')}>
            <option value="lead">Lead</option>
            <option value="qualified">Qualified</option>
            <option value="customer">Customer</option>
          </select>
          <FieldError message={errors.status?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="contact-email">
            Email
          </label>
          <input
            id="contact-email"
            type="email"
            className={form.control}
            aria-invalid={!!errors.email}
            {...email}
            onBlur={(event) => {
              email.onBlur(event)
              check(event.target.value)
            }}
          />
          <FieldError message={errors.email?.message} />
          <DuplicateWarning message={messages.duplicateEmail} duplicates={duplicates} basePath="/contacts" />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="contact-phone">
            Phone
          </label>
          <input id="contact-phone" className={form.control} {...register('phone')} />
          <FieldError message={errors.phone?.message} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="contact-title">
            Job title
          </label>
          <input id="contact-title" className={form.control} {...register('job_title')} />
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="contact-org">
            Organization
          </label>
          <Controller
            control={control}
            name="organization"
            render={({ field }) => (
              <Combobox
                id="contact-org"
                value={field.value}
                onChange={field.onChange}
                search={searchOrganizations}
                queryKey="organizations"
                placeholder="Search organizations"
              />
            )}
          />
          <FieldError message={errors.organization?.message} />
        </div>
        <div className={form.actions}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            Save contact
          </Button>
        </div>
      </form>
    </SidePanel>
  )
}
