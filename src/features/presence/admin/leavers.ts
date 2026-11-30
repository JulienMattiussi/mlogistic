import type { IsoDate } from '@/lib/dates'
import { lastEntries } from '../month'

export interface Leaver {
  name: string
  /** Last day filled in the previous month, null when none. */
  lastDay: IsoDate | null
}

/** More than this behind the team's last entry: likely gone (not just a few days not filled yet). */
const GAP_DAYS = 7

const daysBetween = (from: IsoDate, to: IsoDate) =>
  (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000

/**
 * People who stopped filling the month well before the others did. Compared
 * with the team rather than the month's end: the next month is created a few
 * days before that end, when nobody has filled the last days yet.
 */
export function findLeavers(grid: unknown[][]): Leaver[] {
  const entries = lastEntries(grid)
  const teamLast = entries.reduce<IsoDate | null>(
    (latest, { last }) => (last && (!latest || last > latest) ? last : latest),
    null,
  )
  if (!teamLast) return []
  return entries
    .filter(({ last }) => !last || daysBetween(last, teamLast) > GAP_DAYS)
    .map(({ name, last }) => ({ name, lastDay: last }))
}
