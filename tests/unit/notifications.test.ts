import { beforeEach, expect, it, vi } from 'vitest'
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { remind, withdraw } from '@/lib/notifications'

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: vi.fn(() => true) } }))
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    getDeliveredNotifications: vi.fn(),
    requestPermissions: vi.fn(),
    schedule: vi.fn(),
    cancel: vi.fn(),
    removeDeliveredNotificationsById: vi.fn(),
  },
}))

const reminder = { id: 1, at: new Date(2026, 10, 25, 9), title: 'Onglet', body: 'À créer' }

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true)
  vi.mocked(LocalNotifications.getDeliveredNotifications).mockResolvedValue({ notifications: [] })
  vi.mocked(LocalNotifications.requestPermissions).mockResolvedValue({ display: 'granted' })
})

it('schedules a notification that cannot be swiped away', async () => {
  await remind(reminder)

  expect(LocalNotifications.schedule).toHaveBeenCalledWith({
    notifications: [
      expect.objectContaining({
        id: 1,
        ongoing: true,
        autoCancel: false,
        schedule: expect.objectContaining({ at: reminder.at }),
      }),
    ],
  })
})

it('does not show it twice, nor without permission', async () => {
  vi.mocked(LocalNotifications.getDeliveredNotifications).mockResolvedValue({
    notifications: [{ id: 1, title: 'Onglet', body: 'À créer' }],
  })
  await remind(reminder)
  vi.mocked(LocalNotifications.getDeliveredNotifications).mockResolvedValue({ notifications: [] })
  vi.mocked(LocalNotifications.requestPermissions).mockResolvedValue({ display: 'denied' })
  await remind(reminder)

  expect(LocalNotifications.schedule).not.toHaveBeenCalled()
})

it('withdraws it, shown or to come', async () => {
  await withdraw(1)

  expect(LocalNotifications.cancel).toHaveBeenCalledWith({ notifications: [{ id: 1 }] })
  expect(LocalNotifications.removeDeliveredNotificationsById).toHaveBeenCalledWith({ ids: [1] })
})

it('does nothing in a browser', async () => {
  vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false)
  await remind(reminder)
  await withdraw(1)

  expect(LocalNotifications.schedule).not.toHaveBeenCalled()
  expect(LocalNotifications.cancel).not.toHaveBeenCalled()
})
