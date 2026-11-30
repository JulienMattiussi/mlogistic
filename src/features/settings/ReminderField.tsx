import { CheckboxField } from '@/components/ui/CheckboxField'
import { controlClasses } from '@/components/ui/controlStyles'
import type { ReminderSetting } from './settings'

const DAYS = Array.from({ length: 11 }, (_, days) => days)
const HOURS = Array.from({ length: 15 }, (_, i) => i + 7)

const dayLabel = (days: number) =>
  days === 0
    ? 'Le dernier jour du mois'
    : `${days} ${days > 1 ? 'jours' : 'jour'} avant la fin du mois`

interface Props {
  label: string
  /** What it reminds of, under the switch. */
  hint: string
  value: ReminderSetting
  onChange: (value: ReminderSetting) => void
}

/** A reminder turned on or off, and when in the month it rings. */
export function ReminderField({ label, hint, value, onChange }: Props) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="sr-only">{label}</legend>
      <CheckboxField
        label={label}
        hint={hint}
        checked={value.enabled}
        onChange={(enabled) => onChange({ ...value, enabled })}
      />
      <div className="flex flex-wrap gap-2">
        <select
          aria-label={`${label} : jour`}
          className={`${controlClasses()} min-w-0 flex-1`}
          disabled={!value.enabled}
          value={value.daysBefore}
          onChange={(event) => onChange({ ...value, daysBefore: Number(event.target.value) })}
        >
          {DAYS.map((days) => (
            <option key={days} value={days}>
              {dayLabel(days)}
            </option>
          ))}
        </select>
        <select
          aria-label={`${label} : heure`}
          className={controlClasses()}
          disabled={!value.enabled}
          value={value.hour}
          onChange={(event) => onChange({ ...value, hour: Number(event.target.value) })}
        >
          {HOURS.map((hour) => (
            <option key={hour} value={hour}>
              {hour} h
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  )
}
