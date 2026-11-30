import { useState } from 'react'
import { SELECTED, UNSELECTED } from './codeColors'
import { CODES, type Code } from './codes'

const KEY =
  'flex size-10 items-center justify-center rounded-lg border text-lg font-semibold ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-95'

interface Props {
  value: Code
  onChange: (code: Code) => void
}

/** The quick-fill code, top right: its badge, the five codes on a tap. */
export function BrushPicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const label = (code: Code) => CODES.find((entry) => entry.code === code)!.label
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Code rapide : ${label(value)}`}
        onClick={() => setOpen(!open)}
        className={`${KEY} ${SELECTED[value]}`}
      >
        {value}
      </button>
      {open && (
        <div
          role="group"
          aria-label="Code rapide"
          className="absolute top-12 right-0 z-10 flex gap-1.5 rounded-xl border border-border bg-surface p-2 shadow-lg"
        >
          {CODES.map(({ code, label: name }) => (
            <button
              key={code}
              type="button"
              aria-pressed={code === value}
              aria-label={name}
              onClick={() => {
                onChange(code)
                setOpen(false)
              }}
              className={`${KEY} ${code === value ? SELECTED[code] : `bg-surface ${UNSELECTED[code]}`}`}
            >
              {code}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
