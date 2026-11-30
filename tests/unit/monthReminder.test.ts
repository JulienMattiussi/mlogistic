import { expect, it } from 'vitest'
import { monthReminder } from '@/features/presence/admin/monthReminder'
import type { NextMonthPlan } from '@/features/presence/admin/nextMonth'

const december: NextMonthPlan = {
  kind: 'create',
  source: { title: 'Novembre', sheetId: 1 },
  month: 11,
  title: 'Décembre',
}

it('reminds 5 days before the end of the month, at 9', () => {
  expect(monthReminder(december, new Date(2026, 10, 2, 8))).toMatchObject({
    late: false,
    at: new Date(2026, 10, 25, 9),
    title: 'Onglet Décembre à créer',
  })
})

it('reminds at once when that day is past', () => {
  const now = new Date(2026, 10, 27, 14)
  expect(monthReminder(december, now)).toMatchObject({ late: true })
  expect(monthReminder(december, now)!.at.getTime()).toBe(now.getTime() + 2000)
})

it('reminds at once when even this month is missing', () => {
  const now = new Date(2026, 11, 3, 10)
  expect(monthReminder(december, now)!.at.getTime()).toBe(now.getTime() + 2000)
})

it('says nothing once the next month is there', () => {
  expect(monthReminder({ ...december, month: 0 + 12 }, new Date(2026, 10, 2))).toBeNull()
  expect(
    monthReminder({ ...december, month: 11, title: 'Décembre' }, new Date(2026, 9, 2)),
  ).toBeNull()
})

it('in December, reminds about the next year’s workbook until it is ready', () => {
  expect(monthReminder({ kind: 'newYear' }, new Date(2026, 11, 2, 8))).toMatchObject({
    late: false,
    at: new Date(2026, 11, 26, 9),
    title: 'Classeur 2027 à créer',
  })
  expect(monthReminder({ kind: 'newYear' }, new Date(2026, 11, 28))).toMatchObject({ late: true })
  expect(monthReminder({ kind: 'newYear' }, new Date(2026, 11, 28), true)).toBeNull()
  expect(monthReminder({ kind: 'newYear' }, new Date(2026, 10, 28))).toBeNull()
})
