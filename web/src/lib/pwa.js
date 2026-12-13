/**
 * True when the site runs as an installed app (added to the home screen, opened in its own
 * window), where the browser's reload button and address bar are not there.
 * `navigator.standalone` covers iPhone Safari.
 *
 * @param {Window} [win]
 */
export function isStandalone(win = globalThis.window) {
  if (!win) return false
  return Boolean(
    win.matchMedia?.('(display-mode: standalone)')?.matches || win.navigator?.standalone === true,
  )
}

/**
 * Reloads the app. The site has no service worker, so a plain reload already loads the
 * newest deploy and fresh data.
 *
 * @param {{ win?: Window }} [options]
 */
export function refreshApp({ win = globalThis.window } = {}) {
  win.location.reload()
}
