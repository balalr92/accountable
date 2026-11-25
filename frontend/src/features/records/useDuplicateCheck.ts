import { useState } from 'react'
import type { Duplicate } from '../../api/types'

/** Runs a duplicate lookup when a field loses focus (R-27). It only warns. */
export function useDuplicateCheck(lookup: (value: string) => Promise<Duplicate[]>) {
  const [duplicates, setDuplicates] = useState<Duplicate[]>([])

  async function check(value: string) {
    const trimmed = value.trim()
    if (!trimmed) return setDuplicates([])
    try {
      setDuplicates(await lookup(trimmed))
    } catch {
      setDuplicates([])
    }
  }

  return { duplicates, check }
}
