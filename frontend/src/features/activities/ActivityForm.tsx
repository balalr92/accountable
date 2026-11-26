import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useCreateActivity } from '../../api/activities'
import { Button } from '../../components/Button'
import { FieldError } from '../../components/FieldError'
import { Panel } from '../../components/Panel'
import form from '../../components/form.module.css'
import { timestampForDay, today } from '../../lib/dates'
import { messages } from '../../lib/messages'
import { showSaveError } from '../records/formErrors'
import styles from './ActivityForm.module.css'

const schema = z.object({
  type: z.enum(['note', 'call', 'email']),
  description: z.string().trim().min(1, messages.required),
  date: z.string().min(1, messages.required),
  follow_up_date: z.string(),
})
type Values = z.infer<typeof schema>

const TYPES: { value: Values['type']; label: string }[] = [
  { value: 'note', label: 'Note' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
]

interface Props {
  target: { contact_id: number } | { deal_id: number }
}

/** The "Log activity" panel on a contact's or deal's page. */
export function ActivityForm({ target }: Props) {
  const create = useCreateActivity()
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'note', description: '', date: today(), follow_up_date: '' },
  })
  const type = useWatch({ control, name: 'type' })

  async function save(values: Values) {
    try {
      await create.mutateAsync({
        type: values.type,
        description: values.description,
        occurred_at: timestampForDay(values.date),
        follow_up_date: values.follow_up_date || null,
        ...target,
      })
      toast.success(messages.activityLogged)
      reset({ type: values.type, description: '', date: today(), follow_up_date: '' })
    } catch (error) {
      showSaveError(error, setError)
    }
  }

  return (
    <Panel className={styles.panel}>
      <h2 className="panel-title">Log activity</h2>
      <form className={form.form} onSubmit={handleSubmit(save)} noValidate>
        <div className={styles.types} role="radiogroup" aria-label="Type">
          {TYPES.map((option) => (
            <label
              key={option.value}
              className={`${styles.type} ${type === option.value ? styles.on : ''}`}
            >
              <input type="radio" value={option.value} {...register('type')} />
              {option.label}
            </label>
          ))}
        </div>
        <div className={form.field}>
          <label className={form.label} htmlFor="activity-description">
            What happened
          </label>
          <textarea
            id="activity-description"
            className={form.control}
            rows={3}
            aria-invalid={!!errors.description}
            {...register('description')}
          />
          <FieldError message={errors.description?.message} />
        </div>
        <div className={form.row}>
          <div className={form.field}>
            <label className={form.label} htmlFor="activity-date">
              Date
            </label>
            <input id="activity-date" type="date" className={form.control} {...register('date')} />
            <FieldError message={errors.date?.message} />
          </div>
          <div className={form.field}>
            <label className={form.label} htmlFor="activity-follow">
              Follow up (optional)
            </label>
            <input
              id="activity-follow"
              type="date"
              className={form.control}
              {...register('follow_up_date')}
            />
          </div>
        </div>
        <div className={form.actions}>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            Log activity
          </Button>
        </div>
      </form>
    </Panel>
  )
}
