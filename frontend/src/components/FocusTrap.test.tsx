import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'
import { SidePanel } from './SidePanel'

describe('Tab inside a dialog', () => {
  it('wraps around the confirm dialog in both directions', async () => {
    const user = userEvent.setup()
    render(
      <ConfirmDialog
        title="Delete it?"
        confirmLabel="Delete"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      >
        <p>Sure?</p>
      </ConfirmDialog>,
    )
    const cancel = screen.getByRole('button', { name: 'Cancel' })
    const confirm = screen.getByRole('button', { name: 'Delete' })

    await user.tab()
    expect(confirm).toHaveFocus()
    await user.tab()
    expect(cancel).toHaveFocus()
    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
  })

  it('wraps around the side panel in both directions', async () => {
    const user = userEvent.setup()
    render(
      <SidePanel title="New deal" dirty={false} onClose={vi.fn()}>
        <input aria-label="Name" />
        <button type="button">Save</button>
      </SidePanel>,
    )
    const name = screen.getByLabelText('Name')
    const save = screen.getByRole('button', { name: 'Save' })
    expect(name).toHaveFocus()

    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(save).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('closes the side panel from the dimmed background', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <SidePanel title="New deal" dirty={false} onClose={onClose}>
        <input aria-label="Name" />
      </SidePanel>,
    )
    await user.click(document.querySelector('[role="presentation"]') as HTMLElement)
    expect(onClose).toHaveBeenCalledOnce()
  })
})
