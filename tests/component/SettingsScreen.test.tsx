import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { HomeScreen } from '@/components/home/HomeScreen'
import { AuthProvider } from '@/features/auth'
import { SettingsScreen } from '@/features/settings'
import { saveSettings } from '@/features/settings/useSettings'
import { DEFAULT_SETTINGS, loadSettings } from '@/features/settings/settings'

const julien = {
  email: 'julien@marmelab.com',
  name: 'Julien Mattiussi',
  givenName: 'Julien',
  imageUrl: null,
}
const PRESENCE =
  'https://docs.google.com/spreadsheets/d/1FakePresenceSheetForTests00000000000000000/edit'
const BIKE =
  'https://docs.google.com/spreadsheets/d/1FakeBikeSheetForTests000000000000000000000/edit'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 30) })
  localStorage.clear()
  saveSettings(DEFAULT_SETTINGS)
  window.location.hash = '/settings'
  return () => vi.useRealTimers()
})

function renderBoth() {
  render(
    <AuthProvider>
      <SettingsScreen
        user={julien}
        renderRecapPreview={() => null}
        renderRhythmField={() => null}
      />
      <HomeScreen user={julien} />
    </AuthProvider>,
  )
}

it('saves the sheets and the name, then goes home, which stops asking for them', async () => {
  renderBoth()
  expect(screen.getByRole('link', { name: 'Compléter les réglages' })).toBeVisible()
  const save = screen.getByRole('button', { name: 'Enregistrer' })
  expect(save).toBeDisabled()

  await userEvent.type(screen.getByLabelText('Planning pointage bureau 2026'), PRESENCE)
  await userEvent.type(screen.getByLabelText('Sheet vélo'), `  ${BIKE}  `)
  expect(screen.getByLabelText('Mon nom dans le Sheet')).toHaveAttribute(
    'placeholder',
    'Julien Mattiussi',
  )
  await userEvent.type(screen.getByLabelText('Mon nom dans le Sheet'), 'Julien M.')
  await userEvent.selectOptions(screen.getByLabelText('Thème'), 'Clair')
  await userEvent.click(save)

  expect(window.location.hash).toBe('#/')
  expect(screen.queryByRole('link', { name: 'Compléter les réglages' })).toBeNull()
  expect(JSON.parse(localStorage.getItem('mlogistic.settings')!)).toEqual({
    presenceSheets: [{ year: 2026, url: PRESENCE }],
    bikeSheetUrl: BIKE,
    presenceName: 'Julien M.',
    weekRhythm: DEFAULT_SETTINGS.weekRhythm,
    officeIps: [],
    officeDetection: true,
    recapMessage: '',
    theme: 'light',
    reminders: DEFAULT_SETTINGS.reminders,
  })
})

it('refuses a link that is not a Google Sheet', async () => {
  renderBoth()

  await userEvent.type(screen.getByLabelText('Sheet vélo'), 'https://example.com')

  expect(screen.getByLabelText('Sheet vélo')).toHaveAccessibleDescription(
    'Ce n’est pas une URL de Google Sheet.',
  )
  expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
})

it('adds the current IP as an office one, and the backup box by hand', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response(JSON.stringify({ ip: '82.64.1.2' })))),
  )
  renderBoth()

  expect(await screen.findByText('82.64.1.2')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'C’est le bureau' }))
  expect(screen.getByText('Tu es au bureau')).toBeVisible()

  const other = screen.getByLabelText('Ajouter une IP')
  await userEvent.type(other, '82.64.1')
  expect(other).toHaveAccessibleDescription('Ce n’est pas une adresse IP.')
  await userEvent.type(other, '.3')
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter' }))

  expect(
    within(screen.getByRole('list', { name: 'IP enregistrées' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['82.64.1.2Retirer', '82.64.1.3Retirer'])
  await userEvent.click(screen.getByRole('button', { name: 'Retirer 82.64.1.2' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

  expect(JSON.parse(localStorage.getItem('mlogistic.settings')!).officeIps).toEqual(['82.64.1.3'])
})

it('keeps settings stored before the office IPs existed', () => {
  localStorage.setItem('mlogistic.settings', JSON.stringify({ presenceName: 'Julien' }))
  expect(loadSettings().officeIps).toEqual([])
})

it('adds the next year’s workbook after the last one', async () => {
  saveSettings({ ...DEFAULT_SETTINGS, presenceSheets: [{ year: 2026, url: PRESENCE }] })
  renderBoth()

  await userEvent.click(screen.getByRole('button', { name: 'Ajouter 2027' }))
  await userEvent.type(screen.getByLabelText('Planning pointage bureau 2027'), BIKE)
  await userEvent.click(screen.getByRole('button', { name: 'Retirer 2026' }))
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

  expect(JSON.parse(localStorage.getItem('mlogistic.settings')!).presenceSheets).toEqual([
    { year: 2027, url: BIKE },
  ])
})

it('asks before leaving with unsaved changes, and only then', async () => {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  renderBoth()

  await userEvent.type(screen.getByLabelText('Mon nom dans le Sheet'), 'Julien M.')
  await userEvent.click(screen.getByRole('link', { name: 'Retour' }))
  expect(confirm).toHaveBeenCalledWith('Quitter les réglages sans enregistrer tes changements ?')
  expect(window.location.hash).toBe('#/settings')

  confirm.mockReturnValue(true)
  await userEvent.click(screen.getByRole('link', { name: 'Retour' }))
  expect(window.location.hash).toBe('#/')
})

it('leaves without asking when nothing changed', async () => {
  const confirm = vi.spyOn(window, 'confirm')
  renderBoth()

  await userEvent.click(screen.getByRole('link', { name: 'Retour' }))

  expect(confirm).not.toHaveBeenCalled()
  expect(window.location.hash).toBe('#/')
})
