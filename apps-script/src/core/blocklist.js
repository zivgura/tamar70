// Devices that must not use the site. The owner pastes a device id (from the Visits tab) into
// the BlockedDevices tab; from then on every call from that device is answered "blocked" and
// the site shows a neutral page. Admin and reporting calls are never blocked, so the owner
// can't lock herself out and the Visits tab keeps showing that the device tried.
import { ACTIONS } from '@tamar70/shared'

const CACHE_KEY = 'blocked_devices'
// The Sheet is edited by hand, so a new row takes effect within this long.
const CACHE_SECONDS = 60

const isExempt = (action) =>
  action.startsWith('admin.') || action === ACTIONS.CLIENT_ERROR || action === ACTIONS.CLIENT_VISIT

function blockedIds(ctx) {
  const cached = ctx.cache.get(CACHE_KEY)
  if (cached !== null && cached !== undefined) return new Set(cached ? cached.split('\n') : [])
  const ids = ctx.db
    .all('BlockedDevices')
    .map((row) => String(row.device ?? '').trim())
    .filter(Boolean)
  ctx.cache.put(CACHE_KEY, ids.join('\n'), CACHE_SECONDS)
  return new Set(ids)
}

/** True when this call comes from a blocked device. */
export function isBlocked(ctx, action, device) {
  if (!device || isExempt(action)) return false
  return blockedIds(ctx).has(device)
}
