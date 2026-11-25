import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SidePanel } from './SidePanel'

function setup(dirty: boolean) {
  const onClose = vi.fn()
  render(
    <SidePanel title="New deal" dirty={dirty} onClose={onClose}>
      <input aria-label="Name" />
    </SidePanel>,
  )
  return { onClose, user: userEvent.setup() }
}

describe('SidePanel', () => {
  it('closes a clean form on Escape', async () => {
    const { onClose, user } = setup(false)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByText('Discard changes?')).not.toBeInTheDocument()
  })

  it('asks before closing a changed form', async () => {
    const { onClose, user } = setup(true)
    await user.keyboard('{Escape}')
    expect(screen.getByText('Discard changes?')).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
  })

  it('keeps the form when the user keeps editing', async () => {
    const { onClose, user } = setup(true)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Keep editing' }))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
  })

  it('closes after the user confirms discarding', async () => {
    const { onClose, user } = setup(true)
    await user.click(screen.getByRole('button', { name: 'Close' }))
    await user.click(screen.getByRole('button', { name: 'Discard' }))
    expect(onClose).toHaveBeenCalledOnce()
  })
})
