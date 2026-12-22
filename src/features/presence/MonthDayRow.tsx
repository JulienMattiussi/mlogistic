import { DayLabel } from '@/components/calendar/DayLabel'
import { formatDay } from '@/lib/dates'
import type { DayValue } from './codes'
import { DayPickerRow } from './DayPickerRow'
import type { PresenceDay } from './month'

interface Props {
  day: PresenceDay
  today: boolean
  open: boolean
  onToggle: () => void
  /** The quick-fill code's name, for the badge's label. */
  brushName: string
  onBrush: () => void
  onPick: (value: DayValue) => void
  /** Another write is under way. */
  disabled: boolean
  /** This day is being written. */
  saving: boolean
}

/**
 * A day of the month view: a tap on the badge applies the quick-fill code, a
 * tap on the rest opens the full picker, which closes once the day is complete.
 */
export function MonthDayRow({ day, today, brushName, onBrush, ...row }: Props) {
  const name = formatDay(day.date, { weekday: 'long', day: 'numeric' })
  return (
    <DayPickerRow
      name={name}
      label={<DayLabel date={day.date} today={today} />}
      value={day.value}
      badgeAction={{ label: `${name} : mettre ${brushName}`, onClick: onBrush }}
      {...row}
    />
  )
}
