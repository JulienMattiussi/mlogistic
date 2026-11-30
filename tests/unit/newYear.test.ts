import { expect, it } from 'vitest'
import { nextYearName } from '@/features/presence/admin/newYearApi'

it('names the copy after the next year', () => {
  expect(nextYearName('TEST Planning Pointage Bureau 2026', 2026)).toBe(
    'TEST Planning Pointage Bureau 2027',
  )
  expect(nextYearName('Présence', 2026)).toBe('Présence 2027')
})
