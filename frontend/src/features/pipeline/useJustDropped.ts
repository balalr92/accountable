import { useRef } from 'react'

// The click a drop produces arrives within a few milliseconds; a longer window swallows a real click.
const WINDOW_MS = 50

/** Tells a click that follows a drop apart from a real click on a card. */
export function useJustDropped() {
  const lastDrop = useRef(0)
  return {
    markDrop: () => {
      lastDrop.current = Date.now()
    },
    justDropped: () => Date.now() - lastDrop.current < WINDOW_MS,
  }
}
