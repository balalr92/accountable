import { useRef } from 'react'

const WINDOW_MS = 200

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
