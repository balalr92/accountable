import styles from './StatusChips.module.css'

const CHIPS = [
  { value: '', label: 'All' },
  { value: 'lead', label: 'Lead' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'customer', label: 'Customer' },
]

interface Props {
  value: string
  onChange: (status: string) => void
}

export function StatusChips({ value, onChange }: Props) {
  return (
    <div className={styles.chips} role="group" aria-label="Filter by status">
      {CHIPS.map((chip) => (
        <button
          key={chip.label}
          type="button"
          aria-pressed={value === chip.value}
          className={`${styles.chip} ${value === chip.value ? styles.on : ''}`}
          onClick={() => onChange(chip.value)}
        >
          {chip.label}
        </button>
      ))}
    </div>
  )
}
