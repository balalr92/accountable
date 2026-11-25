import { forwardRef, useEffect, useState, type InputHTMLAttributes } from 'react'
import styles from './MoneyInput.module.css'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | null
  onChange: (value: number | null) => void
}

const show = (value: number | null) => (value === null ? '' : value.toLocaleString('en-US'))

/** Whole dollars with a $ prefix and thousands separators (4.5). */
export const MoneyInput = forwardRef<HTMLInputElement, Props>(function MoneyInput(
  { value, onChange, onBlur, ...props },
  ref,
) {
  const [text, setText] = useState(show(value))
  useEffect(() => setText(show(value)), [value])
  return (
    <div className={styles.wrap}>
      <span className={styles.prefix} aria-hidden="true">
        $
      </span>
      <input
        {...props}
        ref={ref}
        inputMode="numeric"
        className={`${styles.input} num`}
        value={text}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '')
          setText(digits ? Number(digits).toLocaleString('en-US') : '')
          onChange(digits ? Number(digits) : null)
        }}
        onBlur={onBlur}
      />
    </div>
  )
})
