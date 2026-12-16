import { describe, expect, it } from 'vitest'
import { parseAcceptUrl } from '@/lib/officeWatch'
import { acceptedValue, officeSuggestion, dayForWatch } from '@/features/presence/officeSuggestion'

const sightings = (morning: boolean, afternoon: boolean, watching = true) => ({
  seen: { morning, afternoon },
  watching,
})
const empty = { kind: 'empty' } as const
const full = (code: 'P' | 'T') => ({ kind: 'full', code }) as const

describe('officeSuggestion, nothing set yet', () => {
  it('suggests the whole day, or the half seen', () => {
    expect(officeSuggestion(empty, sightings(false, false), 10)).toBeNull()
    // Never seen all day: Télétravail, once the day is over and only if the background check ran.
    expect(officeSuggestion(empty, sightings(false, false), 18)).toEqual({ kind: 'day', code: 'T' })
    expect(officeSuggestion(empty, sightings(false, false, false), 18)).toBeNull()
    expect(officeSuggestion(empty, sightings(true, false), 10)).toEqual({ kind: 'day', code: 'P' })
    expect(officeSuggestion(empty, sightings(true, false), 15)).toEqual({
      kind: 'half',
      half: 'morning',
    })
    expect(officeSuggestion(empty, sightings(false, true), 15)).toEqual({
      kind: 'half',
      half: 'afternoon',
    })
    expect(officeSuggestion(empty, sightings(true, true), 17)).toEqual({ kind: 'day', code: 'P' })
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

it('tells the background check a day’s halves', () => {
  expect(dayForWatch(empty)).toEqual({ morning: null, afternoon: null })
  expect(dayForWatch(full('P'))).toEqual({ morning: 'P', afternoon: 'P' })
  expect(dayForWatch({ kind: 'other', raw: 'RTT' })).toEqual({ morning: '?', afternoon: '?' })
})

describe('acceptedValue', () => {
  const date = '2026-12-02'

  it('writes what the notification proposed, even once the suggestion changed', () => {
    // Proposed in the morning (whole day), tapped after 13 h: still the whole day.
    expect(acceptedValue({ date, from: '', to: 'P' }, date, empty)).toEqual(full('P'))
    expect(acceptedValue({ date, from: 'T', to: 'P/T' }, date, full('T'))).toEqual({
      kind: 'half',
      morning: 'P',
      afternoon: 'T',
    })
  })

  it('writes nothing when today changed since, or for another day', () => {
    expect(acceptedValue({ date, from: '', to: 'P' }, date, full('T'))).toBeNull()
    expect(acceptedValue({ date: '2026-12-01', from: '', to: 'P' }, date, empty)).toBeNull()
  })
})

it('reads the notification button’s link', () => {
  expect(parseAcceptUrl('mlogistic://office/accept?date=2026-12-02&from=T%2FP&to=P&key=k')).toEqual(
    {
      request: { date: '2026-12-02', from: 'T/P', to: 'P' },
      key: 'k',
    },
  )
  // Without the notification's key: another app's link.
  expect(parseAcceptUrl('mlogistic://office/accept?date=2026-12-02&from=&to=P')).toBeNull()
  expect(parseAcceptUrl('mlogistic://office/accept')).toBeNull()
  expect(parseAcceptUrl('mlogistic://other?to=P&date=x')).toBeNull()
})
