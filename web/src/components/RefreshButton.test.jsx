import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { refreshApp } from '../lib/pwa.js'
import { RefreshButton } from './RefreshButton.jsx'

vi.mock('../lib/pwa.js', async (importOriginal) => ({
  ...(await importOriginal()),
  refreshApp: vi.fn(),
}))

const setStandalone = (matches) => {
  window.matchMedia = vi.fn(() => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

afterEach(() => {
  delete window.matchMedia
  vi.mocked(refreshApp).mockClear()
})

describe('RefreshButton', () => {
  it('shows nothing in a browser tab', () => {
    setStandalone(false)
    const { container } = render(<RefreshButton />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows nothing where the browser cannot tell (no matchMedia)', () => {
    const { container } = render(<RefreshButton />)
    expect(container).toBeEmptyDOMElement()
  })

  it('reloads the installed app once, then waits', async () => {
    setStandalone(true)
    render(<RefreshButton />)
    const button = screen.getByRole('button', { name: 'רענון' })
    // Only the arrows icon: no visible text and no tooltip.
    expect(button).toHaveTextContent('')
    expect(button).not.toHaveAttribute('title')
    expect(button.querySelector('svg')).toBeInTheDocument()
    await userEvent.click(button)
    expect(refreshApp).toHaveBeenCalledOnce()
    expect(button).toBeDisabled()
  })
})
