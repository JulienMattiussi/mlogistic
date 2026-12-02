import { expect, it } from 'vitest'
import { formatTally, monthTally } from '@/features/presence/monthTally'

const day = (workday: boolean, value: Parameters<typeof monthTally>[0][number]['value']) => ({
  workday,
  value,
})

it('counts the days off, half days at 0.5, and the working days left to fill', () => {
  const tally = monthTally([
    day(true, { kind: 'full', code: 'A' }),
    day(true, { kind: 'half', morning: 'A', afternoon: 'P' }),
    day(true, { kind: 'full', code: 'P' }),
    day(true, { kind: 'empty' }),
    day(true, { kind: 'empty' }),
    // A holiday left empty is not to fill.
    day(false, { kind: 'empty' }),
  ])
  expect(tally).toEqual({ leave: 1.5, toFill: 2 })
  expect(formatTally(tally)).toBe('1,5 jour de congés · 2 jours à saisir')
})

it('says so when there is nothing to count', () => {
  expect(formatTally({ leave: 0, toFill: 0 })).toBe('aucun congé · tout est saisi')
  expect(formatTally({ leave: 2.5, toFill: 1 })).toBe('2,5 jours de congés · 1 jour à saisir')
})
