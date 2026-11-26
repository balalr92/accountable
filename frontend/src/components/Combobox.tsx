import { useQuery } from '@tanstack/react-query'
import { ChevronDown, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import styles from './Combobox.module.css'

export interface Option {
  id: number
  label: string
  hint?: string | null
}

interface Props {
  value: Option | null
  onChange: (option: Option | null) => void
  /** Asks the server, so it works with thousands of records (spec 4.5). */
  search: (text: string) => Promise<Option[]>
  queryKey: string
  placeholder: string
  /** Listed first, then the search results without repeats. */
  pinned?: Option[]
  pinnedLabel?: string
  invalid?: boolean
  id?: string
}

export function mergeOptions(pinned: Option[], found: Option[], text: string): Option[] {
  const needle = text.trim().toLowerCase()
  const first = pinned.filter((option) => option.label.toLowerCase().includes(needle))
  const taken = new Set(first.map((option) => option.id))
  return [...first, ...found.filter((option) => !taken.has(option.id))]
}

export function Combobox({
  value,
  onChange,
  search,
  queryKey,
  placeholder,
  pinned = [],
  pinnedLabel,
  invalid,
  id,
}: Props) {
  const [text, setText] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(text), 200)
    return () => clearTimeout(timer)
  }, [text])

  const results = useQuery({
    queryKey: ['combobox', queryKey, debounced],
    queryFn: () => search(debounced),
    enabled: open,
    staleTime: 10_000,
  })
  const options = mergeOptions(pinned, results.data ?? [], text)

  function choose(option: Option | null) {
    onChange(option)
    setText('')
    setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => Math.min(index + 1, options.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && open && options[active]) {
      event.preventDefault()
      choose(options[active])
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation()
      setOpen(false)
    }
  }

  const pinnedIds = new Set(pinned.map((option) => option.id))
  return (
    <div
      className={styles.root}
      ref={root}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget as Node)) setOpen(false)
      }}
    >
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={invalid || undefined}
        className={`${styles.input} ${invalid ? styles.invalid : ''}`}
        placeholder={value ? value.label : placeholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setOpen(true)
          setActive(0)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        autoComplete="off"
        data-selected={value ? 'true' : undefined}
      />
      {value && !text ? <span className={styles.selected}>{value.label}</span> : null}
      {value ? (
        <button
          type="button"
          className={styles.icon}
          aria-label="Clear"
          onClick={() => choose(null)}
        >
          <X size={14} />
        </button>
      ) : (
        <ChevronDown size={14} className={styles.chevron} aria-hidden="true" />
      )}
      {open && (
        <ul id={listId} role="listbox" className={styles.list}>
          {options.map((option, index) => (
            <li
              key={option.id}
              role="option"
              aria-selected={option.id === value?.id}
              className={index === active ? styles.active : undefined}
              onMouseDown={(event) => {
                event.preventDefault() // keep the focus in the input
                choose(option)
              }}
            >
              <span>{option.label}</span>
              {pinnedLabel && pinnedIds.has(option.id) ? (
                <span className={styles.tag}>{pinnedLabel}</span>
              ) : null}
              {option.hint && <span className={styles.hint}>{option.hint}</span>}
            </li>
          ))}
          {options.length === 0 && (
            <li className={styles.none}>{results.isFetching ? 'Searching...' : 'No matches'}</li>
          )}
        </ul>
      )}
    </div>
  )
}
