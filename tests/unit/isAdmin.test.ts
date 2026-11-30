import { expect, it, vi } from 'vitest'
import { isAdmin } from '@/features/auth/isAdmin'

vi.mock('@/config', () => ({ ADMIN_EMAILS: ['julien@marmelab.com'] }))

it('lets only the listed accounts administer, whatever the case', () => {
  expect(isAdmin('Julien@Marmelab.com')).toBe(true)
  expect(isAdmin('camille@marmelab.com')).toBe(false)
})
