import { Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import styles from './SearchBox.module.css'

interface Props {
  value: string
  placeholder: string
  onSearch: (text: string) => void
  delay?: number
}

/** Waits 250ms after typing before asking the server (spec 4.4). */
export function SearchBox({ value, placeholder, onSearch, delay = 250 }: Props) {
  const [text, setText] = useState(value)
  const latest = useRef(onSearch)
  latest.current = onSearch

  useEffect(() => setText(value), [value])

  useEffect(() => {
    if (text === value) return
    const timer = setTimeout(() => latest.current(text), delay)
    return () => clearTimeout(timer)
  }, [text, value, delay])

  return (
    <label className={styles.box}>
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => setText(event.target.value)}
      />
    </label>
  )
}
