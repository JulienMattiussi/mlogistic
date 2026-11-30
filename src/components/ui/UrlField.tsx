import { useState } from 'react'
import { Field, type FieldProps } from './Field'

interface Props extends FieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/**
 * A long URL on one line at rest, unfolded over several while edited: in a
 * plain input, only its common start (`https://docs.google.com/spr...`) shows.
 */
export function UrlField({ label, hint, error, action, value, onChange, placeholder }: Props) {
  const [editing, setEditing] = useState(false)
  return (
    <Field label={label} hint={hint} error={error} action={action}>
      {(control) => (
        <textarea
          {...control}
          rows={1}
          inputMode="url"
          spellCheck={false}
          autoCapitalize="off"
          placeholder={placeholder}
          value={value}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          onChange={(event) => onChange(event.target.value.replace(/\s*\n\s*/g, ''))}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault()
          }}
          className={`${control.className} resize-none ${
            editing ? 'field-sizing-content break-all' : 'overflow-hidden whitespace-nowrap'
          }`}
        />
      )}
    </Field>
  )
}
