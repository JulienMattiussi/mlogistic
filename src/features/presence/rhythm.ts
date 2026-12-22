import { mondayOf, weekdayOf, type IsoDate } from '@/lib/dates'
import { parseDayValue, type DayValue } from './codes'
import type { PresenceDay } from './month'

/** Monday to Friday, null on a day that varies. */
export type WeekRhythm = (DayValue | null)[]

/** From the settings, where each day is kept as the sheet writes it. */
export function rhythmOf(stored: string[]): WeekRhythm {
  return stored.map((text) => {
    const value = parseDayValue(text)
    return value.kind === 'full' || value.kind === 'half' ? value : null
  })
}

export function hasRhythm(rhythm: WeekRhythm): boolean {
  return rhythm.some((value) => value !== null)
}

/**
 * What the rhythm writes: working days still empty, from today on (a past
 * day is not declared without being checked), never over a value already there.
 */
export function rhythmPlan(
  days: PresenceDay[],
  rhythm: WeekRhythm,
  today: IsoDate,
  { thisWeekOnly = false } = {},
): Map<IsoDate, DayValue> {
  const plan = new Map<IsoDate, DayValue>()
  for (const day of days) {
    if (!day.workday || day.value.kind !== 'empty' || day.date < today) continue
    if (thisWeekOnly && mondayOf(day.date) !== mondayOf(today)) continue
    const value = rhythm[weekdayOf(day.date)]
    if (value) plan.set(day.date, value)
  }
  return plan
}
