import { describe, expect, it } from 'vitest'
import { groupByWeek, isoFromSerial, localIsoDate, serialOf } from '@/lib/dates'

describe('isoFromSerial', () => {
  it('reads Google Sheets date serials', () => {
    expect(isoFromSerial(46327)).toBe('2026-11-01')
  })
})

describe('localIsoDate', () => {
  it('uses the phone clock, not UTC', () => {
    expect(localIsoDate(new Date(2026, 10, 2, 0, 30))).toBe('2026-11-02')
  })
})

describe('groupByWeek', () => {
  it('cuts on Mondays, gaps and month edges included', () => {
    const days = ['2026-11-02', '2026-11-06', '2026-11-09', '2026-11-13', '2026-11-30'].map(
      (date) => ({ date }),
    )
    expect(groupByWeek(days).map((week) => week.map((day) => day.date))).toEqual([
      ['2026-11-02', '2026-11-06'],
      ['2026-11-09', '2026-11-13'],
      ['2026-11-30'],
    ])
  })

  it('keeps a Sunday with the Monday before it', () => {
    expect(groupByWeek([{ date: '2026-11-02' }, { date: '2026-11-08' }])).toHaveLength(1)
  })
})

describe('serialOf', () => {
  it('is the inverse of isoFromSerial', () => {
    expect(serialOf(2026, 11, 1)).toBe(46357)
    expect(isoFromSerial(serialOf(2027, 0, 1))).toBe('2027-01-01')
  })
})
