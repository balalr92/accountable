import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { addDays, today } from '../../lib/dates'
import { ReopenPrompt } from './ReopenPrompt'

function setup() {
  const onReopen = vi.fn()
  const onCancel = vi.fn()
  render(<ReopenPrompt dealName="Renewal" onReopen={onReopen} onCancel={onCancel} />)
  return { onReopen, onCancel, user: userEvent.setup() }
}

describe('ReopenPrompt', () => {
  it('offers a close date a month out and reopens with it', async () => {
    const { onReopen, user } = setup()
    expect(screen.getByLabelText('New close date')).toHaveValue(addDays(today(), 30))
    await user.click(screen.getByRole('button', { name: 'Reopen' }))
    expect(onReopen).toHaveBeenCalledWith(addDays(today(), 30))
  })

  it('refuses a date in the past', async () => {
    const { onReopen, user } = setup()
    const date = screen.getByLabelText('New close date')
    await user.clear(date)
    await user.type(date, addDays(today(), -1))
    expect(screen.getByRole('alert')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reopen' }))
    expect(onReopen).not.toHaveBeenCalled()
  })

  it('cancels', async () => {
    const { onCancel, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledOnce()
  })
})
