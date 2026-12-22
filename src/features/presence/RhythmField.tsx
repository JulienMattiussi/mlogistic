import { useId, useState } from 'react'
import { formatDayValue, parseDayValue } from './codes'
import { DayPickerRow } from './DayPickerRow'

const WEEKDAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi']

interface Props {
  /** Monday to Friday, as the settings keep them. */
  value: string[]
  onChange: (value: string[]) => void
}

/** The usual week, set in the settings: a day left empty is one that varies. */
export function RhythmField({ value, onChange }: Props) {
  const [open, setOpen] = useState<number | null>(null)
  const id = useId()
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1.5">
      <p id={id} className="font-semibold">
        Ma semaine type
      </p>
      <p className="text-sm text-muted">
        Proposée sur l’accueil pour les jours vides de la semaine, et dans « Tout le mois ». Rien
        n’est écrit sans ton accord. Un jour vide : il varie.
      </p>
      {WEEKDAYS.map((weekday, index) => (
        <DayPickerRow
          key={weekday}
          name={weekday}
          label={weekday}
          value={parseDayValue(value[index])}
          open={open === index}
          onToggle={() => setOpen(open === index ? null : index)}
          onPick={(picked) => {
            onChange(value.map((day, i) => (i === index ? formatDayValue(picked) : day)))
            if (picked.kind !== 'other') setOpen(null)
          }}
        />
      ))}
    </div>
  )
}
