import { AFTERNOON_HOUR, type OfficeSightings } from '@/features/office'
import { halfDay, parseDayValue, type Code, type DayValue } from './codes'

/** From this hour on, an afternoon set to Présentiel without the office seen is questioned. */
const END_OF_DAY_HOUR = 18

type Half = 'morning' | 'afternoon'

/** What today's presence could become, given where the phone has been. */
export type OfficeSuggestion =
  /** Nothing set yet: Présentiel all day (seen there), or Télétravail (never seen, day over). */
  | { kind: 'day'; code: 'P' | 'T' }
  /** Nothing set yet: Présentiel for this half, the other to pick. */
  | { kind: 'half'; half: Half }
  /** Set already: this half changed (the office seen, or not seen). */
  | { kind: 'change'; half: Half; to: Code; value: DayValue }
  | null

function halvesOf(value: DayValue): [Code, Code] | null {
  if (value.kind === 'full') return [value.code, value.code]
  if (value.kind === 'half') return [value.morning, value.afternoon]
  return null
}

/**
 * Not set yet: seen in the morning only, a whole day while the morning lasts,
 * the morning alone after; seen in the afternoon only, the afternoon; both,
 * the whole day; never seen by a running background check, Télétravail at
 * the end of the day. Set already: a half seen at the office but not Présentiel
 * becomes Présentiel; at the end of the day, an afternoon set to Présentiel
 * but never seen there (by a running background check) becomes Télétravail.
 */
export function officeSuggestion(
  value: DayValue,
  sightings: OfficeSightings,
  hour: number,
): OfficeSuggestion {
  const { seen, watching } = sightings
  if (value.kind === 'empty') {
    if (seen.morning && seen.afternoon) return { kind: 'day', code: 'P' }
    if (seen.afternoon) return { kind: 'half', half: 'afternoon' }
    if (seen.morning)
      return hour < AFTERNOON_HOUR ? { kind: 'day', code: 'P' } : { kind: 'half', half: 'morning' }
    return watching && hour >= END_OF_DAY_HOUR ? { kind: 'day', code: 'T' } : null
  }
  const halves = halvesOf(value)
  if (!halves) return null
  const [morning, afternoon] = halves
  const change = (half: Half, to: Code) => ({
    kind: 'change' as const,
    half,
    to,
    value: half === 'morning' ? halfDay(to, afternoon) : halfDay(morning, to),
  })
  if (seen.afternoon && afternoon !== 'P') return change('afternoon', 'P')
  if (seen.morning && morning !== 'P') return change('morning', 'P')
  if (watching && hour >= END_OF_DAY_HOUR && afternoon === 'P' && !seen.afternoon) {
    return change('afternoon', 'T')
  }
  return null
}

/** What Android's background check is told of a day (`?`: something it cannot read). */
export function dayForWatch(value: DayValue): {
  morning: string | null
  afternoon: string | null
} {
  if (value.kind === 'other') return { morning: '?', afternoon: '?' }
  const halves = halvesOf(value)
  return halves ? { morning: halves[0], afternoon: halves[1] } : { morning: null, afternoon: null }
}

/**
 * The value a notification's button wrote, if today is still as the
 * notification saw it (`from`); otherwise nothing: the banner shows what is
 * suggested now.
 */
export function acceptedValue(
  request: { date: string; from: string; to: string },
  date: string,
  value: DayValue,
): DayValue | null {
  if (request.date !== date) return null
  const same = (a: DayValue, b: DayValue) =>
    JSON.stringify(dayForWatch(a)) === JSON.stringify(dayForWatch(b))
  if (!same(parseDayValue(request.from), value)) return null
  const to = parseDayValue(request.to)
  return to.kind === 'full' || to.kind === 'half' ? to : null
}
