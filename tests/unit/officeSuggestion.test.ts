import { describe, expect, it } from 'vitest'
import { officeSuggestion, todayForWatch } from '@/features/presence/officeSuggestion'

const sightings = (morning: boolean, afternoon: boolean, watching = true) => ({
  seen: { morning, afternoon },
  watching,
})
const empty = { kind: 'empty' } as const
const full = (code: 'P' | 'T') => ({ kind: 'full', code }) as const

describe('officeSuggestion, nothing set yet', () => {
  it('suggests the whole day, or the half seen', () => {
    expect(officeSuggestion(empty, sightings(false, false), 10)).toBeNull()
    expect(officeSuggestion(empty, sightings(true, false), 10)).toEqual({ kind: 'day' })
    expect(officeSuggestion(empty, sightings(true, false), 15)).toEqual({
      kind: 'half',
      half: 'morning',
    })
    expect(officeSuggestion(empty, sightings(false, true), 15)).toEqual({
      kind: 'half',
      half: 'afternoon',
    })
    expect(officeSuggestion(empty, sightings(true, true), 17)).toEqual({ kind: 'day' })
  })
})

describe('officeSuggestion, set already', () => {
  it('turns a half seen at the office to Présentiel', () => {
    expect(officeSuggestion(full('T'), sightings(false, true), 15)).toEqual({
      kind: 'change',
      half: 'afternoon',
      to: 'P',
      value: { kind: 'half', morning: 'T', afternoon: 'P' },
    })
    expect(officeSuggestion(full('T'), sightings(true, false), 10)).toMatchObject({
      half: 'morning',
      value: { kind: 'half', morning: 'P', afternoon: 'T' },
    })
    expect(officeSuggestion(full('P'), sightings(true, true), 15)).toBeNull()
  })

  it('questions an afternoon at the office never seen there, at the end of the day', () => {
    expect(officeSuggestion(full('P'), sightings(true, false), 18)).toEqual({
      kind: 'change',
      half: 'afternoon',
      to: 'T',
      value: { kind: 'half', morning: 'P', afternoon: 'T' },
    })
    expect(officeSuggestion(full('P'), sightings(true, false), 17)).toBeNull()
    // Without the background check, not being seen means nothing.
    expect(officeSuggestion(full('P'), sightings(true, false, false), 18)).toBeNull()
  })

  it('leaves a value typed by hand alone', () => {
    expect(officeSuggestion({ kind: 'other', raw: 'RTT' }, sightings(true, true), 15)).toBeNull()
  })
})

it('tells the background check today’s halves', () => {
  expect(todayForWatch(empty)).toEqual({ morning: null, afternoon: null })
  expect(todayForWatch(full('P'))).toEqual({ morning: 'P', afternoon: 'P' })
  expect(todayForWatch({ kind: 'other', raw: 'RTT' })).toEqual({ morning: '?', afternoon: '?' })
})
