import { useQueries } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useEffect, useId, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { contacts } from '../api/contacts'
import { deals } from '../api/deals'
import { organizations } from '../api/organizations'
import styles from './GlobalSearch.module.css'

interface Hit {
  key: string
  group: string
  label: string
  detail: string | null
  to: string
}

const PER_GROUP = 5
const SIZE = 25 // the smallest page the API serves; only the first 5 are shown

/** The top bar's search: up to 5 matches each from organizations, contacts and deals (K2). */
export function GlobalSearch() {
  const resultsId = useId()
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => setTerm(text.trim()), 250)
    return () => clearTimeout(timer)
  }, [text])

  const enabled = term.length > 0
  const [orgs, people, allDeals] = useQueries({
    queries: [
      {
        queryKey: ['organizations', 'search', term],
        queryFn: () => organizations.list({ q: term, sort: 'name', page_size: SIZE }),
        enabled,
      },
      {
        queryKey: ['contacts', 'search', term],
        queryFn: () => contacts.list({ q: term, sort: 'name', page_size: SIZE }),
        enabled,
      },
      {
        queryKey: ['deals', 'search', term],
        queryFn: () => deals.list({ q: term, sort: 'name', page_size: SIZE }),
        enabled,
      },
    ],
  })

  const hits: Hit[] = [
    ...(orgs.data?.items.slice(0, PER_GROUP) ?? []).map((o) => ({
      key: `o${o.id}`,
      group: 'Organizations',
      label: o.name,
      detail: o.industry,
      to: `/organizations/${o.id}`,
    })),
    ...(people.data?.items.slice(0, PER_GROUP) ?? []).map((c) => ({
      key: `c${c.id}`,
      group: 'Contacts',
      label: c.name,
      detail: c.organization_name,
      to: `/contacts/${c.id}`,
    })),
    ...(allDeals.data?.items.slice(0, PER_GROUP) ?? []).map((d) => ({
      key: `d${d.id}`,
      group: 'Deals',
      label: d.name,
      detail: d.organization_name,
      to: `/deals/${d.id}`,
    })),
  ]
  const pending = enabled && (orgs.isFetching || people.isFetching || allDeals.isFetching)

  function pick(hit: Hit | undefined) {
    if (!hit) return
    setOpen(false)
    setText('')
    setTerm('')
    navigate(hit.to)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => Math.min(index + 1, hits.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      pick(hits[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div
      className={styles.root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false)
      }}
    >
      <label className={styles.box}>
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          role="combobox"
          aria-expanded={open && enabled}
          aria-controls={resultsId}
          aria-label="Search everything"
          placeholder="Search"
          value={text}
          autoComplete="off"
          onChange={(event) => {
            setText(event.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
      </label>
      {open && enabled && (
        <div id={resultsId} className={styles.popover} role="listbox" aria-label="Search results">
          {hits.map((hit, index) => (
            <div key={hit.key}>
              {(index === 0 || hits[index - 1].group !== hit.group) && (
                <div className={`label ${styles.group}`}>{hit.group}</div>
              )}
              <button
                type="button"
                role="option"
                aria-selected={index === active}
                className={`${styles.hit} ${index === active ? styles.active : ''}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(hit)}
              >
                <span>{hit.label}</span>
                {hit.detail && <span className={styles.detail}>{hit.detail}</span>}
              </button>
            </div>
          ))}
          {hits.length === 0 && (
            <p className={styles.none}>{pending ? 'Searching...' : `No matches for "${term}"`}</p>
          )}
        </div>
      )}
    </div>
  )
}
