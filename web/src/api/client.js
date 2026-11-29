// The only place the site talks to the backend. If the backend ever moves (Plan B: Cloudflare
// Workers), only this file changes.
import { ACTIONS, ERROR_CODES, RETRYABLE_ERROR_CODES } from '@tamar70/shared'
import { readStored, removeStored } from '../lib/storage.js'

export const API_URL = import.meta.env.VITE_API_URL

// Set when the server says this device is on the block list: the page then shows a neutral
// "not available" screen in place of the site (see components/Layout.jsx).
let blocked = false
const blockedListeners = new Set()
export const isBlockedDevice = () => blocked
export function onBlockedChange(listener) {
  blockedListeners.add(listener)
  return () => blockedListeners.delete(listener)
}
function markBlocked() {
  if (blocked) return
  blocked = true
  removeStored('bootstrap') // the saved copy of the site must not show again
  for (const listener of blockedListeners) listener()
}

export class ApiError extends Error {
  constructor(code, message, details) {
    super(message || code)
    this.name = 'ApiError'
    this.code = code
    this.details = details
  }

  get retryable() {
    return RETRYABLE_ERROR_CODES.includes(this.code) || this.code === 'network'
  }
}

/**
 * The site.bootstrap call index.html already started (see vite.config.js), used once. If it
 * failed or the server was busy, the normal call (with retries) takes over.
 */
function takeEarlyBootstrap() {
  const early = typeof window === 'undefined' ? null : window.__tamar70Boot
  if (!early) return null
  window.__tamar70Boot = undefined
  return early.then((body) =>
    body?.ok && !isHealthCheckAnswer(body.data) ? body.data : apiCall(ACTIONS.BOOTSTRAP),
  )
}

/**
 * What the server's doGet answers (see apps-script/src/main.js). A POST should never get it,
 * but the error log showed it can happen now and then. It looks like a success, so without
 * this check it would be taken for the real answer.
 */
export function isHealthCheckAnswer(data) {
  return data?.service === 'tamar70' && 'schema_version' in data
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function once(action, payload, { url, fetchImpl, signal }) {
  let res
  try {
    res = await fetchImpl(url, {
      method: 'POST',
      // text/plain keeps this a "simple" request: no CORS preflight, which Apps Script can't answer.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      // The device id is only read, never made here: a first visit has none yet.
      body: JSON.stringify({ action, payload, device: readStored('device') ?? undefined }),
      redirect: 'follow',
      signal,
    })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError('network', 'Could not reach the server')
  }
  if (!res.ok) throw new ApiError('network', `HTTP ${res.status}`)

  let body
  try {
    body = await res.json()
  } catch {
    throw new ApiError(ERROR_CODES.INTERNAL, 'The server sent an unreadable answer')
  }
  if (body?.ok) {
    // Retryable, like a busy server: asking again normally gets the real answer.
    if (isHealthCheckAnswer(body.data)) {
      throw new ApiError(
        ERROR_CODES.INTERNAL,
        `The server answered ${action} with its health check`,
      )
    }
    return body.data
  }
  const { code = ERROR_CODES.INTERNAL, message, details } = body?.error ?? {}
  if (code === ERROR_CODES.BLOCKED) markBlocked()
  throw new ApiError(code, message, details)
}

/**
 * Calls one API action. Network failures and busy/internal errors are retried with
 * exponential backoff and jitter (Apps Script shares 30 concurrent executions between all
 * visitors). Retrying a submission is safe: the server dedupes it by its edit token.
 */
export async function apiCall(action, payload = {}, options = {}) {
  const {
    url = API_URL,
    fetchImpl = (...args) => fetch(...args),
    retries = 3,
    baseDelayMs = 600,
    signal,
  } = options
  if (!url) throw new ApiError('not_configured', 'The API URL is not configured yet')

  for (let attempt = 0; ; attempt++) {
    try {
      return await once(action, payload, { url, fetchImpl, signal })
    } catch (err) {
      if (!(err instanceof ApiError) || !err.retryable || attempt >= retries) throw err
      await sleep(baseDelayMs * 2 ** attempt * (0.5 + Math.random()))
    }
  }
}

export const api = {
  site: (opts) => apiCall(ACTIONS.SITE, {}, opts),
  bootstrap: (opts) => takeEarlyBootstrap() ?? apiCall(ACTIONS.BOOTSTRAP, {}, opts),
  categories: (opts) => apiCall(ACTIONS.CATEGORIES_LIST, {}, opts),
  stories: (opts) => apiCall(ACTIONS.STORIES_LIST, {}, opts),
  story: (id, opts) => apiCall(ACTIONS.STORIES_GET, { id }, opts),
  submitStory: (submission, opts) => apiCall(ACTIONS.STORIES_SUBMIT, submission, opts),
  startUpload: (request, opts) => apiCall(ACTIONS.MEDIA_START, request, opts),
  finishUpload: (request, opts) => apiCall(ACTIONS.MEDIA_FINISH, request, opts),
  startUploads: (request, opts) => apiCall(ACTIONS.MEDIA_START_MANY, request, opts),
  finishUploads: (request, opts) => apiCall(ACTIONS.MEDIA_FINISH_MANY, request, opts),
  // The contributor's own story, from the device that sent it
  gallery: () => apiCall(ACTIONS.GALLERY),
  importGoogleDoc: (url) => apiCall(ACTIONS.GOOGLE_DOC_IMPORT, { url }),
  getOwn: (request, opts) => apiCall(ACTIONS.OWN_GET, request, opts),
  updateOwn: (request, opts) => apiCall(ACTIONS.OWN_UPDATE, request, opts),
  deleteOwn: (request, opts) => apiCall(ACTIONS.OWN_DELETE, request, opts),
  updateOwnPhoto: (request, opts) => apiCall(ACTIONS.OWN_MEDIA_UPDATE, request, opts),
  removeOwnPhoto: (request, opts) => apiCall(ACTIONS.OWN_MEDIA_REMOVE, request, opts),
}

/** A private token for editing one's own story later. Kept on the device, never shown. */
export function newEditToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
