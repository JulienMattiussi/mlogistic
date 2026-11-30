import { Field, type FieldProps } from './Field'

interface Props extends FieldProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/** Text over several lines, growing with its content. */
export function TextAreaField({ label, hint, error, value, onChange, placeholder }: Props) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <textarea
          {...control}
          rows={3}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${control.className} field-sizing-content min-h-20 resize-none`}
        />
      )}
    </Field>
  )
}
