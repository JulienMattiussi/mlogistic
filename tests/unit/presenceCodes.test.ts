import { describe, expect, it } from 'vitest'
import { describeDayValue, formatDayValue, halfDay, parseDayValue } from '@/features/presence/codes'

describe('parseDayValue', () => {
  it('reads whole days and half days, whatever the case and spacing', () => {
    expect(parseDayValue('P')).toEqual({ kind: 'full', code: 'P' })
    expect(parseDayValue(' t ')).toEqual({ kind: 'full', code: 'T' })
    expect(parseDayValue('p/t')).toEqual({ kind: 'half', morning: 'P', afternoon: 'T' })
    expect(parseDayValue('D / P')).toEqual({ kind: 'half', morning: 'D', afternoon: 'P' })
  })

  it('treats a blank cell as empty and keeps anything else as typed', () => {
    expect(parseDayValue('')).toEqual({ kind: 'empty' })
    expect(parseDayValue(undefined)).toEqual({ kind: 'empty' })
    expect(parseDayValue('*')).toEqual({ kind: 'other', raw: '*' })
    expect(parseDayValue('P/X')).toEqual({ kind: 'other', raw: 'P/X' })
  })
})

describe('halfDay', () => {
  it('turns the same code on both halves into a whole day', () => {
    expect(halfDay('T', 'T')).toEqual({ kind: 'full', code: 'T' })
  })
})

describe('formatDayValue', () => {
  it('writes back what the sheet expects', () => {
    expect(formatDayValue(parseDayValue('p/t'))).toBe('P/T')
    expect(formatDayValue({ kind: 'full', code: 'S' })).toBe('S')
    expect(formatDayValue({ kind: 'empty' })).toBe('')
    expect(formatDayValue({ kind: 'other', raw: '*' })).toBe('*')
  })
})

describe('describeDayValue', () => {
  it('spells the codes out for screen readers', () => {
    expect(describeDayValue(parseDayValue('P/T'))).toBe(
      'Matin : Présentiel, après-midi : Télétravail',
    )
  })
})
