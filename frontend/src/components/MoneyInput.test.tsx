import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { MoneyInput } from './MoneyInput'

function Harness({ start }: { start: number | null }) {
  const [value, setValue] = useState<number | null>(start)
  return (
    <>
      <MoneyInput aria-label="Value" value={value} onChange={setValue} />
      <output>{value === null ? 'empty' : value}</output>
    </>
  )
}

describe('MoneyInput', () => {
  it('shows thousands separators and reports whole dollars', async () => {
    const user = userEvent.setup()
    render(<Harness start={null} />)
    await user.type(screen.getByLabelText('Value'), '48000')
    expect(screen.getByLabelText('Value')).toHaveValue('48,000')
    expect(screen.getByRole('status')).toHaveTextContent('48000')
  })

  it('ignores anything but digits and reports nothing when cleared', async () => {
    const user = userEvent.setup()
    render(<Harness start={1200} />)
    const input = screen.getByLabelText('Value')
    expect(input).toHaveValue('1,200')
    await user.clear(input)
    expect(screen.getByRole('status')).toHaveTextContent('empty')
    await user.type(input, 'ab$1.5')
    expect(input).toHaveValue('15')
  })
})
