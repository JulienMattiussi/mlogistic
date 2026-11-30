import { capitalize } from '@/lib/text'
import { formatDay, type IsoDate } from '@/lib/dates'

/**
 * Weekday in a column of its own, the day numbers right-aligned under each
 * other; today stands out.
 */
export function DayLabel({ date, today = false }: { date: IsoDate; today?: boolean }) {
  const weekday = formatDay(date, { weekday: 'long' })
  return (
    <span className={`flex items-baseline ${today ? 'font-bold text-accent' : ''}`}>
      <span className="w-24">{capitalize(weekday)}</span>
      <span className="w-6 text-right tabular-nums">{formatDay(date, { day: 'numeric' })}</span>
    </span>
  )
}
