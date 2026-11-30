import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { EraseIcon, FullDayIcon, HalfDayIcon } from '@/components/ui/icons'
import { Spinner } from '@/components/ui/Spinner'
import { SELECTED, UNSELECTED } from './codeColors'
import { CODES, halfDay, type Code, type DayValue } from './codes'

interface Props {
  value: DayValue
  onChange: (value: DayValue) => void
  /** Another write is under way: wait for it. */
  disabled?: boolean
  /** This day is being written. */
  busy?: boolean
  /** Half-day mode open, these halves already picked (the office seen this afternoon, say). */
  preset?: [Code | null, Code | null]
}

const KEY =
  'flex flex-col items-center justify-center rounded-xl border font-semibold transition select-none ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95 ' +
  'disabled:opacity-40 disabled:active:scale-100'
const ON = 'disabled:opacity-100'
const OFF = 'bg-surface hover:bg-surface-2'

/**
 * Whole day by default, the usual P and T bigger on the first row. The
 * half-day mode opens on demand, or by itself on a half-day already set.
 */
export function DayPicker({ value, onChange, disabled = false, busy = false, preset }: Props) {
  const [halves, setHalves] = useState(value.kind === 'half' || preset !== undefined)
  const fullCode = value.kind === 'full' ? value.code : null

  return (
    <div className="flex flex-col gap-3">
      {halves ? (
        <HalfDays
          value={value}
          onChange={onChange}
          disabled={disabled || busy}
          busy={busy}
          preset={preset}
        />
      ) : (
        <div role="group" aria-label="Journée entière" className="grid grid-cols-6 gap-2">
          {CODES.map(({ code, label }, index) => (
            <button
              key={code}
              type="button"
              aria-pressed={fullCode === code}
              aria-label={label}
              disabled={disabled || busy}
              onClick={() => onChange({ kind: 'full', code })}
              className={`${KEY} gap-0.5 px-1 ${index < 2 ? 'col-span-3 py-3' : 'col-span-2 py-2'} ${fullCode === code ? `${ON} ${SELECTED[code]}` : `${OFF} ${UNSELECTED[code]}`}`}
            >
              <span className={index < 2 ? 'text-2xl' : 'text-xl'}>{code}</span>
              <span className="text-xs font-normal">{label}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-2 text-sm">
        <Button size="sm" onClick={() => setHalves(!halves)}>
          {halves ? <FullDayIcon /> : <HalfDayIcon />}
          {halves ? 'Journée entière' : 'Matin / après-midi'}
        </Button>
        {busy && (
          <p role="status" className="flex items-center gap-2 text-muted">
            <Spinner />
            Enregistrement...
          </p>
        )}
        {!busy && value.kind !== 'empty' && (
          <Button size="sm" disabled={disabled} onClick={() => onChange({ kind: 'empty' })}>
            <EraseIcon />
            Effacer
          </Button>
        )}
      </div>
    </div>
  )
}

function halvesOf(value: DayValue): [Code | null, Code | null] {
  if (value.kind === 'full') return [value.code, value.code]
  if (value.kind === 'half') return [value.morning, value.afternoon]
  return [null, null]
}

/** A half picked alone waits for the other one before anything is written. */
function HalfDays({
  value,
  onChange,
  disabled,
  preset,
}: Required<Omit<Props, 'preset'>> & Pick<Props, 'preset'>) {
  const [pending, setPending] = useState(
    value.kind === 'empty' && preset ? preset : halvesOf(value),
  )
  const [morning, afternoon] = pending

  const pick = (half: 0 | 1, code: Code) => {
    const next: [Code | null, Code | null] = half === 0 ? [code, afternoon] : [morning, code]
    setPending(next)
    if (next[0] && next[1]) onChange(halfDay(next[0], next[1]))
  }

  return (
    <div className="flex flex-col gap-2">
      {(['Matin', 'Après-midi'] as const).map((title, half) => (
        <div key={title} role="group" aria-label={title} className="flex items-center gap-2">
          <span className="w-20 shrink-0 text-sm text-muted">{title}</span>
          <div className="grid flex-1 grid-cols-5 gap-1.5">
            {CODES.map(({ code, label }) => {
              const on = pending[half] === code
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${title} : ${label}`}
                  disabled={disabled}
                  onClick={() => pick(half as 0 | 1, code)}
                  className={`${KEY} py-2 text-lg ${on ? `${ON} ${SELECTED[code]}` : `${OFF} ${UNSELECTED[code]}`}`}
                >
                  {code}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
