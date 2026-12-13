import { useSyncExternalStore } from 'react'
import { isStandalone } from './pwa.js'

const QUERY = '(display-mode: standalone)'

function subscribe(onChange) {
  const mql = window.matchMedia?.(QUERY)
  mql?.addEventListener?.('change', onChange)
  return () => mql?.removeEventListener?.('change', onChange)
}

/** True while the site runs as an installed app. */
export function useIsStandalone() {
  return useSyncExternalStore(
    subscribe,
    () => isStandalone(),
    () => false,
  )
}
