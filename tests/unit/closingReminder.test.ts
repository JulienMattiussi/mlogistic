import { expect, it } from 'vitest'
import { closingReminder } from '@/features/bike/closingReminder'

const lastDayAt17 = { daysBefore: 0, hour: 17 }

it('rings on the chosen day of the month to close', () => {
  expect(
    closingReminder({ year: 2026, month: 10 }, new Date(2026, 10, 2, 8), lastDayAt17),
  ).toMatchObject({
    at: new Date(2026, 10, 30, 17),
    title: 'Novembre à clôturer',
  })
  expect(
    closingReminder({ year: 2026, month: 10 }, new Date(2026, 10, 2), { daysBefore: 3, hour: 9 })!
      .at,
  ).toEqual(new Date(2026, 10, 27, 9))
})

it('rings right away once past, or for an earlier month still open', () => {
  const late = new Date(2026, 10, 30, 18)
  expect(closingReminder({ year: 2026, month: 10 }, late, lastDayAt17)!.at.getTime()).toBe(
    late.getTime() + 2000,
  )
  const december = new Date(2026, 11, 1, 8)
  expect(closingReminder({ year: 2026, month: 10 }, december, lastDayAt17)!.at.getTime()).toBe(
    december.getTime() + 2000,
  )
})

it('is not needed once the month is closed, even early', () => {
  expect(closingReminder({ year: 2026, month: 11 }, new Date(2026, 10, 20), lastDayAt17)).toBeNull()
})
