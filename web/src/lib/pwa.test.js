import { describe, expect, it, vi } from 'vitest'
import { isStandalone, refreshApp } from './pwa.js'

const fakeWin = ({ standalone, matches } = {}) => ({
  matchMedia: () => ({ matches: Boolean(matches) }),
  navigator: { standalone },
  location: { reload: vi.fn() },
})

describe('isStandalone', () => {
  it('is true in the installed app (standalone display mode)', () => {
    expect(isStandalone(fakeWin({ matches: true }))).toBe(true)
  })

  it('is true on an iPhone home-screen app', () => {
    expect(isStandalone(fakeWin({ standalone: true }))).toBe(true)
  })

  it('is false in a browser tab, or with no window', () => {
    expect(isStandalone(fakeWin({}))).toBe(false)
    expect(isStandalone(fakeWin({ standalone: false }))).toBe(false)
    expect(isStandalone(null)).toBe(false)
  })
})

describe('refreshApp', () => {
  it('reloads the page', () => {
    const win = fakeWin()
    refreshApp({ win })
    expect(win.location.reload).toHaveBeenCalledOnce()
  })
})
