import { describe, expect, it } from 'vitest'
import { readPresenceMonth } from '@/features/presence/month'
import { hasRhythm, rhythmOf, rhythmPlan } from '@/features/presence/rhythm'
import { novemberGrid } from '../support/presenceGrid'

const P = { kind: 'full', code: 'P' } as const
const T = { kind: 'full', code: 'T' } as const
const P_T = { kind: 'half', morning: 'P', afternoon: 'T' } as const

const november = (codes: Record<number, string> = {}) =>
  readPresenceMonth('Novembre', novemberGrid({ Julien: codes }), 'Julien', 2026, 10).days

describe('rhythmOf', () => {
  it('reads each day as the sheet writes it, null when it varies or is not a code', () => {
    expect(rhythmOf(['P', 'p/t', '', 'X', 'T/T'])).toEqual([P, P_T, null, null, T])
  })

  it('is set as soon as one day is', () => {
    expect(hasRhythm(rhythmOf(['', '', '', '', '']))).toBe(false)
    expect(hasRhythm(rhythmOf(['', '', 'T', '', '']))).toBe(true)
  })
})

describe('rhythmPlan', () => {
  // Monday P, Wednesday T, Friday P then T, Tuesday and Thursday vary.
  const rhythm = rhythmOf(['P', '', 'T', '', 'P/T'])

  it('fills the empty working days from today on, each with its weekday', () => {
    // Wednesday 4: Monday 2 has gone; Wednesday 11 is a holiday.
    const plan = rhythmPlan(november({ 6: 'A' }), rhythm, '2026-11-04')
    expect([...plan]).toEqual([
      ['2026-11-04', T],
      ['2026-11-09', P],
      ['2026-11-13', P_T],
      ['2026-11-16', P],
      ['2026-11-18', T],
      ['2026-11-20', P_T],
      ['2026-11-23', P],
      ['2026-11-25', T],
      ['2026-11-27', P_T],
      ['2026-11-30', P],
    ])
  })

  it('stays within the week on the home screen', () => {
    const plan = rhythmPlan(november(), rhythm, '2026-11-04', { thisWeekOnly: true })
    expect([...plan.keys()]).toEqual(['2026-11-04', '2026-11-06'])
  })

  it('leaves a day already filled as it is', () => {
    const plan = rhythmPlan(november({ 4: 'P', 6: 'x' }), rhythm, '2026-11-04', {
      thisWeekOnly: true,
    })
    expect(plan.size).toBe(0)
  })
})
