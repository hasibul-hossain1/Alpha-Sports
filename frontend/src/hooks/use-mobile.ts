import { useSyncExternalStore } from "react"

// Matches the lg breakpoint, where the sidebar takes its own column. Tablets need the whole width for tables.
const query = "(max-width: 1023px)"

function subscribe(onChange: () => void) {
  const list = window.matchMedia(query)
  list.addEventListener("change", onChange)
  return () => list.removeEventListener("change", onChange)
}

export function useIsMobile() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}
