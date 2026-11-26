import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { messages } from '../lib/messages'
import { ConfirmDialog } from './ConfirmDialog'
import styles from './SidePanel.module.css'

const FIRST_FIELD = 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

interface Props {
  title: string
  dirty: boolean
  onClose: () => void
  children: ReactNode
}

/** The 480px form panel. Closing a changed form asks first (spec 4.5). */
export function SidePanel({ title, dirty, onClose, children }: Props) {
  const [asking, setAsking] = useState(false)
  const panel = useRef<HTMLElement>(null)

  function requestClose() {
    if (dirty) setAsking(true)
    else onClose()
  }

  /** Tab stays inside the panel while it is open. */
  function trapFocus(event: KeyboardEvent) {
    if (event.key !== 'Tab' || !panel.current) return
    const focusable = panel.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  // The confirm dialog on top handles its own keys.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (asking) return
      if (event.key === 'Escape') requestClose()
      else trapFocus(event)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })

  useEffect(() => panel.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus(), [])

  return createPortal(
    <>
      <div className={styles.dim} role="presentation" onClick={requestClose} />
      <aside
        ref={panel}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className={styles.header}>
          <h2 className="panel-title">{title}</h2>
          <button type="button" className={styles.close} onClick={requestClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        <div className={styles.body}>{children}</div>
      </aside>
      {asking && (
        <ConfirmDialog
          title={messages.discardTitle}
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onCancel={() => setAsking(false)}
          onConfirm={() => {
            setAsking(false)
            onClose()
          }}
        >
          <p>{messages.discardBody}</p>
        </ConfirmDialog>
      )}
    </>,
    document.body,
  )
}
