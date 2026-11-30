import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'

/**
 * No real network nor windows in unit tests (jsdom does not implement
 * window.open): a test that needs them stubs its own.
 */
beforeEach(() => {
  vi.stubGlobal(
    'open',
    vi.fn(() => null),
  )
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.reject(new Error('network disabled in tests'))),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})
