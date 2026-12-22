import { render, screen, waitForElementToBeRemoved, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '@/App'
import { AuthProvider } from '@/features/auth'
import * as google from '@/features/auth/googleAuth'
import * as api from '@/features/presence/presenceApi'
import { readPresenceMonth } from '@/features/presence/month'
import { clearPresenceCache } from '@/features/presence/usePresenceMonth'
import { DEFAULT_SETTINGS } from '@/features/settings/settings'
import { saveSettings } from '@/features/settings/useSettings'
import { novemberGrid } from '../support/presenceGrid'

vi.mock('@/features/auth/googleAuth', async (importOriginal) => ({
  ...(await importOriginal<typeof google>()),
  restoreSession: vi.fn(),
  getAccessToken: vi.fn(() => Promise.resolve('token')),
}))
vi.mock('@/features/presence/presenceApi', () => ({
  loadPresenceMonth: vi.fn(),
  savePresenceDays: vi.fn(),
}))

const SHEET =
  'https://docs.google.com/spreadsheets/d/1FakePresenceSheetForTests00000000000000000/edit'
const november = {
  url: 'https://docs.google.com/spreadsheets/d/x/edit#gid=1',
  ...readPresenceMonth(
    'Novembre',
    novemberGrid({ 'Julien Mattiussi': { 2: 'P', 3: 'p/t' } }),
    'Julien Mattiussi',
    2026,
    10,
  ),
}

beforeEach(() => {
  clearPresenceCache()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 2, 9) })
  vi.mocked(google.restoreSession).mockResolvedValue({
    email: 'julien@marmelab.com',
    name: 'Julien Mattiussi',
    givenName: 'Julien',
    imageUrl: null,
  })
  vi.mocked(api.loadPresenceMonth).mockResolvedValue(november)
  vi.mocked(api.savePresenceDays).mockResolvedValue()
  saveSettings({ ...DEFAULT_SETTINGS, presenceSheets: [{ year: 2026, url: SHEET }] })
  window.location.hash = '/presence'
  return () => vi.useRealTimers()
})

function renderApp() {
  render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  )
}

it('lists the working days with their code, and saves a day picked in the list', async () => {
  renderApp()

  const monday = await screen.findByRole('button', { name: /lundi 2 : Présentiel/ })
  expect(api.loadPresenceMonth).toHaveBeenCalledWith(
    'token',
    '1FakePresenceSheetForTests00000000000000000',
    'Julien Mattiussi',
    2026,
    10,
  )
  expect(screen.getByRole('button', { name: /mardi 3 : .*après-midi : Télétravail/ })).toBeVisible()
  expect(screen.queryByRole('button', { name: /samedi 7/ })).toBeNull()

  await userEvent.click(monday)
  await userEvent.click(screen.getByRole('button', { name: 'Télétravail' }))

  expect(api.savePresenceDays).toHaveBeenCalledWith(
    'token',
    '1FakePresenceSheetForTests00000000000000000',
    november,
    [{ day: november.days[1], value: { kind: 'full', code: 'T' } }],
  )
  expect(await screen.findByRole('button', { name: /lundi 2 : Télétravail/ })).toBeVisible()
})

it('groups the days by week, holidays shown but not editable', async () => {
  renderApp()

  const week = await screen.findByRole('region', { name: 'Semaine du 9 au 13 novembre' })
  expect(
    within(week)
      // The rows themselves, not their quick-fill badges.
      .getAllByRole('button', { expanded: false })
      .map((day) => day.getAttribute('aria-label')),
  ).toEqual([
    'lundi 9 : Non renseigné',
    'mardi 10 : Non renseigné',
    'jeudi 12 : Non renseigné',
    'vendredi 13 : Non renseigné',
  ])
  expect(within(week).getByText('Férié').closest('li')).toHaveTextContent(/Mercredi\s*11/)
  expect(screen.getByRole('region', { name: 'Semaine du 30 novembre' })).toBeVisible()
  expect(screen.queryByText(/samedi/)).toBeNull()
})

it('shows the write under way', async () => {
  let finish = () => {}
  vi.mocked(api.savePresenceDays).mockReturnValue(new Promise((resolve) => (finish = resolve)))
  renderApp()

  await userEvent.click(await screen.findByRole('button', { name: /^lundi 2 : (?!mettre)/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Absent' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Enregistrement...')
  expect(screen.getByRole('button', { name: 'Télétravail' })).toBeDisabled()
  finish()
  await waitForElementToBeRemoved(() => screen.queryByRole('status'))
})

it('puts the day back and tells why when the write fails', async () => {
  vi.mocked(api.savePresenceDays).mockRejectedValue(new Error('Les lignes du Sheet ont bougé'))
  renderApp()

  await userEvent.click(await screen.findByRole('button', { name: /^lundi 2 : (?!mettre)/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Absent' }))

  expect(await screen.findByRole('alert')).toHaveTextContent('Les lignes du Sheet ont bougé')
  expect(screen.getByRole('button', { name: /lundi 2 : Présentiel/ })).toBeVisible()

  await userEvent.click(screen.getByRole('button', { name: 'Recharger' }))
  expect(screen.queryByRole('alert')).toBeNull()
  await screen.findByRole('button', { name: /^lundi 2 : (?!mettre)/ })
  expect(api.loadPresenceMonth).toHaveBeenCalledTimes(2)
})

it('shows today on the home screen, ready to be filled', async () => {
  window.location.hash = ''
  renderApp()

  const today = await screen.findByRole('region', { name: 'Aujourd’hui' })
  expect(within(today).getByText('lundi 2 novembre')).toBeVisible()
  expect(await within(today).findByRole('button', { name: 'Présentiel' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

it('asks for the workbook of a year it does not know', async () => {
  renderApp()
  await screen.findByRole('button', { name: /^lundi 2 : (?!mettre)/ })

  await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }))
  await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Pas de Sheet de présence pour 2027 : ajoute-le dans les réglages.',
  )
})

it('sends to the settings when the year has no workbook, rather than retrying', async () => {
  renderApp()
  await screen.findByRole('button', { name: /^lundi 2 : (?!mettre)/ })
  await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }))
  await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }))

  expect(await screen.findByRole('link', { name: 'Ouvrir les réglages' })).toHaveAttribute(
    'href',
    '#/settings',
  )
  expect(screen.queryByRole('button', { name: 'Réessayer' })).toBeNull()
})

it('offers to try again after a network failure', async () => {
  vi.mocked(api.loadPresenceMonth).mockRejectedValueOnce(new TypeError('Failed to fetch'))
  renderApp()

  await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }))

  expect(await screen.findByRole('button', { name: /^lundi 2 : (?!mettre)/ })).toBeVisible()
})

it('shows the month read before at once, then reads it again', async () => {
  window.location.hash = ''
  renderApp()
  const today = await screen.findByRole('region', { name: 'Aujourd’hui' })
  await within(today).findByRole('button', { name: 'Présentiel' })
  vi.mocked(api.loadPresenceMonth).mockReturnValue(new Promise(() => {}))

  await userEvent.click(within(today).getByRole('link', { name: 'Tout le mois' }))

  expect(await screen.findByRole('button', { name: /lundi 2 : Présentiel/ })).toBeVisible()
  expect(screen.queryByText('Lecture du Sheet...')).toBeNull()
  expect(api.loadPresenceMonth).toHaveBeenCalledTimes(2)
})

describe('the usual week', () => {
  const T = { kind: 'full', code: 'T' } as const
  const P_T = { kind: 'half', morning: 'P', afternoon: 'T' } as const
  const day = (date: string) => november.days.find((candidate) => candidate.date === date)!

  beforeEach(() => {
    saveSettings({
      ...DEFAULT_SETTINGS,
      presenceSheets: [{ year: 2026, url: SHEET }],
      weekRhythm: ['P', '', 'T', '', 'P/T'],
    })
  })

  it('offers on the home screen to fill this week’s empty days', async () => {
    window.location.hash = ''
    renderApp()

    const today = await screen.findByRole('region', { name: 'Aujourd’hui' })
    await userEvent.click(
      await within(today).findByRole('button', { name: 'Appliquer ma semaine type' }),
    )

    expect(api.savePresenceDays).toHaveBeenCalledWith('token', expect.any(String), november, [
      { day: day('2026-11-04'), value: T },
      { day: day('2026-11-06'), value: P_T },
    ])
    expect(within(today).queryByRole('button', { name: 'Appliquer ma semaine type' })).toBeNull()
  })

  it('fills the month’s empty days from today on, once confirmed', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderApp()

    await userEvent.click(await screen.findByRole('button', { name: 'Appliquer ma semaine type' }))

    expect(window.confirm).toHaveBeenCalledWith(
      'Appliquer ta semaine type aux 11 jours vides à partir d’aujourd’hui ?',
    )
    const [, , , writes] = vi.mocked(api.savePresenceDays).mock.calls[0]!
    expect(writes.map(({ day }) => day.date)).not.toContain('2026-11-02')
    expect(writes.map(({ day }) => day.date)).not.toContain('2026-11-11')
    expect(
      await screen.findByRole('button', { name: /vendredi 6 : Matin : Présentiel/ }),
    ).toBeVisible()
  })
})

it('offers no usual week when none is set', async () => {
  window.location.hash = ''
  renderApp()
  const today = await screen.findByRole('region', { name: 'Aujourd’hui' })
  await within(today).findByRole('button', { name: 'Présentiel' })
  expect(screen.queryByRole('button', { name: 'Appliquer ma semaine type' })).toBeNull()
})
