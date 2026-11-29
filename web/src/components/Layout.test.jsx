import { QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, apiCall, isBlockedDevice } from '../api/client.js'
import { createQueryClient } from '../api/queries.js'
import { LanguageProvider } from '../i18n/language.jsx'
import { writeStored } from '../lib/storage.js'
import { routes } from '../routes.jsx'

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('a blocked device', () => {
  it('sees only a plain notice once the server says it is blocked', async () => {
    // The site is already showing (and the last answer is saved on the device).
    vi.spyOn(api, 'bootstrap').mockReturnValue(new Promise(() => {}))
    writeStored('bootstrap', { at: Date.now(), data: { site: {}, categories: [], stories: [] } })
    const router = createMemoryRouter(routes, { initialEntries: ['/'] })
    render(
      <QueryClientProvider client={createQueryClient()}>
        <LanguageProvider>
          <RouterProvider router={router} />
        </LanguageProvider>
      </QueryClientProvider>,
    )
    expect(await screen.findByRole('link', { name: 'תמר בת 70' })).toBeInTheDocument()
    expect(screen.queryByText('הדף הזה אינו זמין.')).not.toBeInTheDocument()

    // The server's answer for a device on the block list.
    const fetchImpl = () =>
      Promise.resolve(
        new Response(
          JSON.stringify({ ok: false, error: { code: 'blocked', message: 'Not available' } }),
        ),
      )
    await act(() =>
      apiCall('site.bootstrap', {}, { url: 'https://script.example/exec', fetchImpl }).catch(
        () => {},
      ),
    )

    expect(isBlockedDevice()).toBe(true)
    expect(screen.getByRole('alert')).toHaveTextContent('הדף הזה אינו זמין.')
    // Nothing of the site is left: no header, no add-a-story button, no saved copy.
    expect(screen.queryByRole('link', { name: 'תמר בת 70' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /הוספת סיפור|סיפור/ })).not.toBeInTheDocument()
    expect(window.localStorage.getItem('tamar70.bootstrap')).toBeNull()
  })
})
