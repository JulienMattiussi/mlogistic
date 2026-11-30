import type { DayValue } from '@/features/presence'
import type { IsoDate } from '@/lib/dates'

/** What the presence says about riding: a P (even half a day) is a ride, an S depends on where. */
export type Suggestion = 'ride' | 'decide' | 'none'

export function suggestionOf(value: DayValue): Suggestion {
  const codes =
    value.kind === 'full'
      ? [value.code]
      : value.kind === 'half'
        ? [value.morning, value.afternoon]
        : []
  if (codes.includes('P')) return 'ride'
  if (codes.includes('S')) return 'decide'
  return 'none'
}

/**
 * The days whose ride does not match the presence: a P not ridden, or a
 * T, A, D... ridden. S days are the user's call and never count.
 */
export function mismatches(
  dates: IsoDate[],
  ridden: Set<IsoDate>,
  suggestions: Map<IsoDate, Suggestion>,
): IsoDate[] {
  return dates.filter((date) => {
    const suggestion = suggestions.get(date) ?? 'none'
    return suggestion !== 'decide' && (suggestion === 'ride') !== ridden.has(date)
  })
}
