import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog'

function setup() {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  render(
    <ConfirmDialog
      title='Delete "Harbor Health"?'
      confirmLabel="Delete organization"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>Its 6 contacts and 2 deals will be kept, with no organization.</p>
      <p>This can&apos;t be undone.</p>
    </ConfirmDialog>,
  )
  return { onConfirm, onCancel, user: userEvent.setup() }
}

describe('ConfirmDialog', () => {
  it('opens with focus on Cancel', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  it('shows the impact sentence', () => {
    setup()
    expect(
      screen.getByText('Its 6 contacts and 2 deals will be kept, with no organization.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('alertdialog', { name: 'Delete "Harbor Health"?' })).toBeInTheDocument()
  })

  it('Escape cancels and does not confirm', async () => {
    const { onCancel, onConfirm, user } = setup()
    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('confirms only when the delete button is pressed', async () => {
    const { onConfirm, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Delete organization' }))
    expect(onConfirm).toHaveBeenCalledOnce()
  })
})
