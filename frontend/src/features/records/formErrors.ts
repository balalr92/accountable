import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toast } from 'sonner'
import { ApiError } from '../../api/client'
import { messages } from '../../lib/messages'

/**
 * Shows a failed save: 422 errors go under their fields, the rest is a toast.
 * `formErrorField` is where record-level errors (such as "email or phone") appear.
 */
export function showSaveError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  formErrorField?: Path<T>,
) {
  if (error instanceof ApiError && error.status === 422) {
    for (const [field, message] of Object.entries(error.fieldErrors)) {
      setError(field as Path<T>, { type: 'server', message })
    }
    if (error.formError && formErrorField)
      setError(formErrorField, { type: 'server', message: error.formError })
  }
  toast.error(messages.saveFailed)
}
