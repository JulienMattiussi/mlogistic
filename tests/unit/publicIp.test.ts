import { expect, it } from 'vitest'
import { isIpAddress, isOfficeIp } from '@/lib/publicIp'

it('recognizes IPv4 and IPv6 addresses only', () => {
  expect(isIpAddress('82.64.1.2')).toBe(true)
  expect(isIpAddress(' 2a01:e0a:1::42 ')).toBe(true)
  expect(isIpAddress('82.64.1')).toBe(false)
  expect(isIpAddress('256.1.1.1')).toBe(false)
  expect(isIpAddress('bureau')).toBe(false)
})

it('recognises an office IP whatever the spaces and case', () => {
  expect(isOfficeIp('82.64.1.2', [' 82.64.1.2 ', '203.0.113.7'])).toBe(true)
  expect(isOfficeIp('2001:DB8::1', ['2001:db8::1'])).toBe(true)
  expect(isOfficeIp('82.64.1.3', ['82.64.1.2'])).toBe(false)
  expect(isOfficeIp('82.64.1.2', [])).toBe(false)
})
