import { beforeEach, expect, it, vi } from 'vitest'
import { App } from '@capacitor/app'
import { onAcceptRequest } from '@/lib/officeWatch'

const native = vi.hoisted(() => ({ takeAcceptKey: vi.fn() }))
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
  registerPlugin: () => native,
}))
vi.mock('@capacitor/app', () => ({
  App: { getLaunchUrl: vi.fn(), addListener: vi.fn(() => Promise.resolve({ remove: vi.fn() })) },
}))

const LINK = 'mlogistic://office/accept?date=2026-12-02&from=&to=P&key='

beforeEach(() => {
  native.takeAcceptKey.mockImplementation(({ key }: { key: string }) =>
    Promise.resolve({ valid: key === 'ours' }),
  )
})

it('passes on the notification’s proposal once Android recognises its key', async () => {
  vi.mocked(App.getLaunchUrl).mockResolvedValue({ url: `${LINK}ours` })
  const accept = vi.fn()
  onAcceptRequest(accept)
  await vi.waitFor(() =>
    expect(accept).toHaveBeenCalledWith({ date: '2026-12-02', from: '', to: 'P' }),
  )
})

it('ignores a link made by another app', async () => {
  vi.mocked(App.getLaunchUrl).mockResolvedValue({ url: `${LINK}forged` })
  const accept = vi.fn()
  onAcceptRequest(accept)
  await vi.waitFor(() => expect(native.takeAcceptKey).toHaveBeenCalledWith({ key: 'forged' }))
  await Promise.resolve()
  expect(accept).not.toHaveBeenCalled()
})
