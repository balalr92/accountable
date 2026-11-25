import { useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import form from '../../components/form.module.css'
import { addDays, today } from '../../lib/dates'
import { messages } from '../../lib/messages'

interface Props {
  dealName: string
  onCancel: () => void
  onReopen: (closeDate: string) => void
}

/** Dropping a Won or Lost card into an open column asks for a new close date (R-28). */
export function ReopenPrompt({ dealName, onCancel, onReopen }: Props) {
  const [date, setDate] = useState(addDays(today(), 30))
  const tooEarly = date < today()
  return (
    <ConfirmDialog
      title={`Reopen ${dealName}?`}
      confirmLabel="Reopen"
      danger={false}
      onCancel={onCancel}
      onConfirm={() => !tooEarly && onReopen(date)}
    >
      <div className={form.field}>
        <label className={form.label} htmlFor="reopen-date">
          New close date
        </label>
        <input
          id="reopen-date"
          type="date"
          className={form.control}
          value={date}
          aria-invalid={tooEarly}
          onChange={(event) => setDate(event.target.value)}
        />
        {tooEarly && <p role="alert">{messages.reopenDate}</p>}
      </div>
    </ConfirmDialog>
  )
}
