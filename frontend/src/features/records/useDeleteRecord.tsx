import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import type { DeleteImpact } from '../../api/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { deleteImpactSentence, type RecordKind } from '../../lib/deleteImpact'
import { messages, type Noun } from '../../lib/messages'

interface Resource {
  deleteImpact: (id: number) => Promise<DeleteImpact>
  useDelete: () => { mutateAsync: (id: number) => Promise<unknown>; isPending: boolean }
}

interface Pending {
  id: number
  name: string
  impact: DeleteImpact
}

const NOUNS: Record<RecordKind, Noun> = {
  organization: 'Organization',
  contact: 'Contact',
  deal: 'Deal',
}

/** Fetches the delete impact, asks first, deletes, toasts (R-13). */
export function useDeleteRecord(kind: RecordKind, resource: Resource, onDeleted?: () => void) {
  const [pending, setPending] = useState<Pending | null>(null)
  const remove = resource.useDelete()

  async function requestDelete(record: { id: number; name: string }) {
    try {
      const impact = await resource.deleteImpact(record.id)
      setPending({ id: record.id, name: record.name, impact })
    } catch {
      toast.error(messages.deleteFailed)
    }
  }

  async function confirm() {
    if (!pending) return
    try {
      await remove.mutateAsync(pending.id)
      toast.success(messages.deleted(NOUNS[kind]))
      setPending(null)
      onDeleted?.()
    } catch {
      toast.error(messages.deleteFailed)
    }
  }

  const dialog: ReactNode = pending && (
    <ConfirmDialog
      title={`Delete "${pending.name}"?`}
      confirmLabel={`Delete ${kind}`}
      busy={remove.isPending}
      onCancel={() => setPending(null)}
      onConfirm={confirm}
    >
      <p>{deleteImpactSentence(kind, pending.impact)}</p>
      <p>This can&apos;t be undone.</p>
    </ConfirmDialog>
  )

  return { requestDelete, dialog }
}
