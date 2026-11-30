import { expect, it } from 'vitest'
import { isSetupError, SetupError } from '@/lib/errors'
import { GoogleApiError } from '@/lib/google/client'

it('sends to the settings for what they can fix, and only that', () => {
  expect(isSetupError(new SetupError('Pas de Sheet'))).toBe(true)
  expect(isSetupError(new GoogleApiError(404, 'Sheet introuvable'))).toBe(true)
  expect(isSetupError(new GoogleApiError(403, 'Accès refusé'))).toBe(true)
  expect(isSetupError(new GoogleApiError(500, 'Erreur Google'))).toBe(false)
  expect(isSetupError(new TypeError('Failed to fetch'))).toBe(false)
})
