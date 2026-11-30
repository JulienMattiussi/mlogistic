import { useEffect, useRef, type ReactNode } from 'react'
import { formatDay, groupByWeek, isWeekend, localIsoDate, type IsoDate } from '@/lib/dates'
import { DayLabel } from './DayLabel'
import type { ShownMonth } from './useShownMonth'

interface Day {
  date: IsoDate
  workday: boolean
}

interface Props<T extends Day> {
  days: T[]
  shown: ShownMonth
  slide: 'next' | 'prev' | null
  /** A working day's row, inside its `<li>`. */
  renderDay: (day: T) => ReactNode
  /** After the last week, in the scrolled list (an action on the whole month). */
  footer?: ReactNode
}

/**
 * A month's weekdays, one block per week (no title on screen), holidays
 * greyed and not editable; it slides in from the side of the arrow tapped,
 * today's row centred when the month has it.
 */
export function WeekList<T extends Day>({ days, shown, slide, renderDay, footer }: Props<T>) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const today = list.current?.querySelector(`[data-date="${localIsoDate()}"]`)
    // Absent from some test environments (jsdom).
    today?.scrollIntoView?.({ block: 'center' })
  }, [shown.year, shown.month])

  return (
    <div
      ref={list}
      key={`${shown.year}-${shown.month}`}
      className={`-mx-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-2 ${
        slide === 'next' ? 'animate-month-next' : slide === 'prev' ? 'animate-month-prev' : ''
      }`}
    >
      {groupByWeek(days.filter((day) => !isWeekend(day.date))).map((week) => (
        <section
          key={week[0]!.date}
          aria-label={weekTitle(week)}
          className="shrink-0 overflow-hidden rounded-xl border border-border"
        >
          <ul className="[&>li:first-child]:border-t-0">
            {week.map((day) =>
              day.workday ? (
                <li key={day.date} data-date={day.date} className="border-t border-border px-3">
                  {renderDay(day)}
                </li>
              ) : (
                <li
                  key={day.date}
                  data-date={day.date}
                  className="flex items-center justify-between gap-3 border-t border-border px-3 py-3 text-muted"
                >
                  <DayLabel date={day.date} />
                  <span className="text-sm italic">Férié</span>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
      {footer}
    </div>
  )
}

/** For screen readers only: on screen, the weeks are just set apart. */
function weekTitle(days: Day[]): string {
  const first = days[0]!.date
  const last = days[days.length - 1]!.date
  const end = formatDay(last, { day: 'numeric', month: 'long' })
  if (first === last) return `Semaine du ${end}`
  const sameMonth = first.slice(0, 7) === last.slice(0, 7)
  const start = formatDay(first, sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'long' })
  return `Semaine du ${start} au ${end}`
}
