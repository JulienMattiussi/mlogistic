import { controlClasses } from './controlStyles'
import { useId, type ReactNode } from 'react'

export interface FieldProps {
  label: string
  /** Help under the field, replaced by the error when there is one. */
  hint?: string
  error?: string
  /** A small button on the label's line (« Retirer », say). */
  action?: ReactNode
}

interface ControlProps {
  id: string
  'aria-invalid': true | undefined
  'aria-describedby': string | undefined
  className: string
}

/** Label, help and error around a control, wired for screen readers. */
export function Field({
  label,
  hint,
  error,
  action,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId()
  const help = error ?? hint
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {action}
      </div>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': help ? `${id}-help` : undefined,
        className: `w-full ${controlClasses(Boolean(error))}`,
      })}
      {help && (
        <p id={`${id}-help`} className={`text-sm ${error ? 'text-danger' : 'text-muted'}`}>
          {help}
        </p>
      )}
    </div>
  )
}
