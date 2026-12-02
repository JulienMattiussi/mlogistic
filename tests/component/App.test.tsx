import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { App } from '@/App'
import { AuthProvider } from '@/features/auth'
import * as google from '@/features/auth/googleAuth'
import { googleFetch } from '@/lib/google/client'

vi.mock('@/features/auth/googleAuth', async (importOriginal) => ({
  ...(await importOriginal<typeof google>()),
  restoreSession: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(() => Promise.resolve()),
  getAccessToken: vi.fn(() => Promise.resolve('token')),
}))

// The settings' copy in Drive: none here, and nothing sent.
vi.mock('@/lib/google/appData', () => ({
  readAppFile: vi.fn(() => Promise.resolve(null)),
  writeAppFile: vi.fn(() => Promise.resolve()),
}))

const julien = {
  email: 'julien@marmelab.com',
  name: 'Julien M',
  givenName: 'Julien',
  imageUrl: null,
}

function renderApp() {
  render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  )
}

beforeEach(() => {
  window.location.hash = ''
  vi.mocked(google.restoreSession).mockResolvedValue(null)
})

it('signs in with Google, then out from the settings', async () => {
  vi.mocked(google.signIn).mockResolvedValue(julien)
  renderApp()

  await userEvent.click(await screen.findByRole('button', { name: 'Se connecter avec Google' }))
  expect(await screen.findByText('Bonjour Julien')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('link', { name: 'Réglages' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
  expect(await screen.findByRole('button', { name: 'Se connecter avec Google' })).toBeVisible()
  expect(google.signOut).toHaveBeenCalled()
})

it('opens straight on the home screen when the session survived', async () => {
  vi.mocked(google.restoreSession).mockResolvedValue(julien)
  renderApp()

  expect(await screen.findByText('Bonjour Julien')).toBeInTheDocument()
})

it('tells why the sign-in failed', async () => {
  vi.mocked(google.signIn).mockRejectedValue(
    new google.SignInError('Seuls les comptes @marmelab.com sont acceptés.'),
  )
  renderApp()

  await userEvent.click(await screen.findByRole('button', { name: 'Se connecter avec Google' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Seuls les comptes @marmelab.com')
})

it('goes back to the sign-in screen when Google refuses the session on any call', async () => {
  vi.mocked(google.restoreSession).mockResolvedValue(julien)
  renderApp()
  expect(await screen.findByText('Bonjour Julien')).toBeInTheDocument()

  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{}', { status: 401 }))),
  )
  await expect(googleFetch('token', 'https://sheets.googleapis.com/x')).rejects.toThrow()
  vi.unstubAllGlobals()

  expect(await screen.findByRole('button', { name: 'Se connecter avec Google' })).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('Session Google refusée : reconnecte-toi.')
})
