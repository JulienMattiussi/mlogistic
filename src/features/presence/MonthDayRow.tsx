import { DayLabel } from '@/components/calendar/DayLabel'
import { Collapse } from '@/components/ui/Collapse'
import { formatDay } from '@/lib/dates'
import { CodeBadge } from './CodeBadge'
import { describeDayValue, type DayValue } from './codes'
import { DayPicker } from './DayPicker'
import type { PresenceDay } from './month'

/** The month's badges as buttons: the quick-fill one on each row, the empty one by the month. */
export const BADGE_BUTTON =
  'shrink-0 rounded-lg py-2 focus-visible:outline-2 focus-visible:outline-accent active:scale-95 disabled:opacity-40'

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
export function MonthDayRow({
  day,
  today,
  open,
  onToggle,
  brushName,
  onBrush,
  onPick,
  disabled,
  saving,
}: Props) {
  const name = formatDay(day.date, { weekday: 'long', day: 'numeric' })
  return (
    <>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${name} : ${describeDayValue(day.value)}`}
          onClick={onToggle}
          className="flex-1 py-3 text-left focus-visible:outline-2 focus-visible:outline-accent"
        >
          <DayLabel date={day.date} today={today} />
        </button>
        <button
          type="button"
          aria-label={`${name} : mettre ${brushName}`}
          disabled={disabled}
          onClick={onBrush}
          className={BADGE_BUTTON}
        >
          <CodeBadge value={day.value} busy={saving} />
        </button>
      </div>
      <Collapse open={open}>
        <div className="pb-4">
          <DayPicker value={day.value} onChange={onPick} disabled={disabled} busy={saving} />
        </div>
      </Collapse>
    </>
  )
}
