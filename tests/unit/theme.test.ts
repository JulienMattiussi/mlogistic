import { afterEach, expect, it, vi } from 'vitest'
import { applyTheme } from '@/lib/theme'

/** The phone set to light or dark, and the way to change it live. */
function phoneIn(light: boolean) {
  const listeners = new Set<() => void>()
  const media = {
    matches: light,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => media)
  return {
    set: (value: boolean) => {
      media.matches = value
      listeners.forEach((listener) => listener())
    },
    listeners,
  }
}

afterEach(() => vi.unstubAllGlobals())

const current = () => document.documentElement.dataset.theme

it('applies the chosen theme, whatever the phone says', () => {
  phoneIn(true)
  applyTheme('dark')
  expect(current()).toBe('dark')
  applyTheme('light')
  expect(current()).toBe('light')
})

it('follows the phone live, until told to stop', () => {
  const phone = phoneIn(false)
  const stop = applyTheme('system')
  expect(current()).toBe('dark')
  phone.set(true)
  expect(current()).toBe('light')
  stop()
  expect(phone.listeners.size).toBe(0)
})
