import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { PhoneChecklist } from '@/features/settings/PhoneChecklist'
import * as phone from '@/lib/phoneSettings'

vi.mock('@/lib/phoneSettings', () => ({
  phoneStatus: vi.fn(),
  onAppResumed: vi.fn(() => () => undefined),
  openAppSettings: vi.fn(() => Promise.resolve()),
  openBatteryExemption: vi.fn(() => Promise.resolve()),
  openNotificationSettings: vi.fn(() => Promise.resolve()),
}))

it('says what holds the background check back, with the way to fix it', async () => {
  vi.mocked(phone.phoneStatus).mockResolvedValue({
    notifications: true,
    batteryExempt: false,
    backgroundRestricted: false,
  })
  render(<PhoneChecklist />)

  expect(await screen.findByText('Autorisées.')).toBeVisible()
  expect(screen.getByText(/Optimisée/)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Lever la restriction' }))
  expect(phone.openBatteryExemption).toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: 'Autoriser' })).toBeNull()
  // Makers' own battery savers cannot be read: only advice and the app's screen.
  await userEvent.click(screen.getByRole('button', { name: 'Ouvrir les infos de l’appli' }))
  expect(phone.openAppSettings).toHaveBeenCalled()
})

it('shows nothing outside the Android app', async () => {
  vi.mocked(phone.phoneStatus).mockResolvedValue(null)
  const { container } = render(<PhoneChecklist />)
  await Promise.resolve()
  expect(container).toBeEmptyDOMElement()
})
